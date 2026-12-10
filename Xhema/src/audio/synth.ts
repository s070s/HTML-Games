// Small Web Audio synthesizer: oscillator voices with an attack / hold / release envelope, a music
// bus and a sound-effects bus feeding one master gain. The AudioContext comes from an injected
// factory so tests run without a browser, and every call is safe when no context exists.

export interface AudioParamLike {
  value: number;
  setValueAtTime(value: number, time: number): unknown;
  linearRampToValueAtTime(value: number, time: number): unknown;
}

export interface GainNodeLike {
  gain: AudioParamLike;
  connect(destination: unknown): unknown;
  disconnect(): void;
}

export interface OscillatorLike {
  type: string;
  frequency: AudioParamLike;
  onended: (() => void) | null;
  connect(destination: unknown): unknown;
  disconnect(): void;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface AudioContextLike {
  readonly currentTime: number;
  readonly destination: unknown;
  createGain(): GainNodeLike;
  createOscillator(): OscillatorLike;
  resume(): Promise<void>;
  suspend(): Promise<void>;
}

export type ContextFactory = () => AudioContextLike | null;
export type Bus = "music" | "sfx";

export interface ToneOptions {
  /** MIDI note number (69 = A4 = 440 Hz). */
  note: number;
  /** Seconds the note is held at full level, before its release. */
  duration: number;
  type?: OscillatorType;
  /** Peak level 0..1 of this voice. */
  gain?: number;
  attack?: number;
  release?: number;
  /** Context time in seconds to start at; default now. */
  when?: number;
  bus?: Bus;
}

export const DEFAULT_MAX_VOICES = 24;
const MIN_MIDI = 0;
const MAX_MIDI = 127;
const A4_MIDI = 69;
const A4_FREQUENCY = 440;
const SEMITONES_PER_OCTAVE = 12;
const DEFAULT_GAIN = 0.2;
const DEFAULT_ATTACK = 0.01;
const DEFAULT_RELEASE = 0.15;
/** Fast fade used when a voice is cut early, so it does not click. */
const CUT_FADE_SECONDS = 0.03;
/** Silence after the release before the oscillator is stopped. */
const STOP_MARGIN_SECONDS = 0.05;
const BUSES: readonly Bus[] = ["music", "sfx"];

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function noteToFrequency(midi: number): number {
  const note = clamp(midi, MIN_MIDI, MAX_MIDI);
  return A4_FREQUENCY * 2 ** ((note - A4_MIDI) / SEMITONES_PER_OCTAVE);
}

/** The browser's AudioContext, or null when the platform has none (or it refuses to start). */
export function browserContextFactory(): AudioContextLike | null {
  try {
    const scope = globalThis as unknown as {
      AudioContext?: new () => AudioContextLike;
      webkitAudioContext?: new () => AudioContextLike;
    };
    const Constructor = scope.AudioContext ?? scope.webkitAudioContext;
    return Constructor ? new Constructor() : null;
  } catch {
    return null;
  }
}

interface Voice {
  oscillator: OscillatorLike;
  envelope: GainNodeLike;
  bus: Bus;
}

interface Graph {
  context: AudioContextLike;
  master: GainNodeLike;
  buses: Record<Bus, GainNodeLike>;
}

export class Synth {
  private graph: Graph | null = null;
  private voices: Voice[] = [];
  private masterGain = 1;
  private busGains: Record<Bus, number> = { music: 1, sfx: 1 };

  constructor(
    private readonly createContext: ContextFactory = browserContextFactory,
    private readonly maxVoices: number = DEFAULT_MAX_VOICES,
  ) {}

  /** Context time in seconds; 0 while there is no context. */
  get currentTime(): number {
    return this.graph?.context.currentTime ?? 0;
  }

  get voiceCount(): number {
    return this.voices.length;
  }

  /** Creates the context on first use (call from a user gesture) and starts it. */
  resume(): void {
    const graph = this.ensureGraph();
    if (!graph) return;
    this.ignoreRejection(() => graph.context.resume());
  }

  suspend(): void {
    const graph = this.graph;
    if (!graph) return;
    this.ignoreRejection(() => graph.context.suspend());
  }

  setMasterGain(value: number): void {
    this.masterGain = clamp(value, 0, 1);
    this.graph?.master.gain.setValueAtTime(this.masterGain, this.currentTime);
  }

  setMusicGain(value: number): void {
    this.setBusGain("music", value);
  }

  setSfxGain(value: number): void {
    this.setBusGain("sfx", value);
  }

  /** Plays one note. Dropped silently when there is no context yet. */
  playTone(options: ToneOptions): void {
    const graph = this.graph;
    if (!graph) return;
    try {
      this.startVoice(graph, options);
    } catch {
      // Audio must never break the game.
    }
  }

  /** Fades out every voice of one bus (music stops without waiting for its notes to end). */
  stopBus(bus: Bus): void {
    for (const voice of this.voices.filter((candidate) => candidate.bus === bus)) {
      this.cutVoice(voice);
    }
  }

  private setBusGain(bus: Bus, value: number): void {
    this.busGains[bus] = clamp(value, 0, 1);
    this.graph?.buses[bus].gain.setValueAtTime(this.busGains[bus], this.currentTime);
  }

  private ensureGraph(): Graph | null {
    if (this.graph) return this.graph;
    try {
      const context = this.createContext();
      if (!context) return null;
      const master = context.createGain();
      master.gain.value = this.masterGain;
      master.connect(context.destination);
      const buses = { music: context.createGain(), sfx: context.createGain() };
      for (const bus of BUSES) {
        buses[bus].gain.value = this.busGains[bus];
        buses[bus].connect(master);
      }
      this.graph = { context, master, buses };
    } catch {
      this.graph = null;
    }
    return this.graph;
  }

  private startVoice(graph: Graph, options: ToneOptions): void {
    const { context } = graph;
    const start = options.when ?? context.currentTime;
    const attack = Math.max(0, options.attack ?? DEFAULT_ATTACK);
    const release = Math.max(0, options.release ?? DEFAULT_RELEASE);
    const peak = clamp(options.gain ?? DEFAULT_GAIN, 0, 1);
    const holdEnd = start + Math.max(attack, options.duration);
    const bus = options.bus ?? "sfx";

    const oscillator = context.createOscillator();
    oscillator.type = options.type ?? "sine";
    oscillator.frequency.value = noteToFrequency(options.note);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(peak, start + attack);
    envelope.gain.setValueAtTime(peak, holdEnd);
    envelope.gain.linearRampToValueAtTime(0, holdEnd + release);
    oscillator.connect(envelope);
    envelope.connect(graph.buses[bus]);

    const voice: Voice = { oscillator, envelope, bus };
    oscillator.onended = () => this.releaseVoice(voice);
    this.voices.push(voice);
    oscillator.start(start);
    oscillator.stop(holdEnd + release + STOP_MARGIN_SECONDS);

    while (this.voices.length > this.maxVoices) {
      const oldest = this.voices[0];
      if (!oldest) break;
      this.cutVoice(oldest);
    }
  }

  /** Fades a voice out now and forgets it. */
  private cutVoice(voice: Voice): void {
    const now = this.currentTime;
    try {
      voice.envelope.gain.setValueAtTime(voice.envelope.gain.value, now);
      voice.envelope.gain.linearRampToValueAtTime(0, now + CUT_FADE_SECONDS);
      voice.oscillator.stop(now + CUT_FADE_SECONDS);
    } catch {
      // The oscillator may already have stopped.
    }
    this.releaseVoice(voice);
  }

  private releaseVoice(voice: Voice): void {
    this.voices = this.voices.filter((candidate) => candidate !== voice);
    voice.oscillator.onended = null;
    try {
      voice.oscillator.disconnect();
      voice.envelope.disconnect();
    } catch {
      // Already disconnected.
    }
  }

  private ignoreRejection(action: () => Promise<void>): void {
    try {
      void Promise.resolve(action()).catch(() => undefined);
    } catch {
      // A context that is already closed throws; nothing to do.
    }
  }
}
