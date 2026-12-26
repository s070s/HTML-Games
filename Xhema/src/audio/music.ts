// Calm generative music in a major key: a pure generator (seed + bar index -> notes) and a small
// player that schedules those notes a short time ahead of the audio clock.

import { createRng } from "../core/rng";
import type { Synth } from "./synth";

export type MusicVoice = "pad" | "arp";

export interface BarNote {
  midi: number;
  /** Start inside the bar, in beats. */
  startBeat: number;
  beats: number;
  voice: MusicVoice;
}

export const BEATS_PER_BAR = 4;
export const DEFAULT_TEMPO_BPM = 76;
/** Notes of the major scale, in semitones above the tonic. */
export const MAJOR_SCALE_STEPS: readonly number[] = [0, 2, 4, 5, 7, 9, 11];
/** Tonics (MIDI, octave 3) of the keys used: C, D, F and G major. */
export const KEY_TONICS: readonly number[] = [48, 50, 53, 55];
/** Chord roots as scale degrees (0 = I); each loop is four bars. */
const PROGRESSIONS: readonly (readonly number[])[] = [
  [0, 5, 3, 4],
  [0, 3, 5, 4],
  [0, 4, 5, 3],
];
const DEGREES_PER_OCTAVE = MAJOR_SCALE_STEPS.length;
const SEMITONES_PER_OCTAVE = 12;
const CHORD_DEGREE_OFFSETS = [0, 2, 4];
const ARP_STEPS_PER_BAR = 8;
const ARP_STEP_BEATS = BEATS_PER_BAR / ARP_STEPS_PER_BAR;
const ARP_REST_CHANCE = 0.25;
/** The arpeggio sits an octave of scale degrees above the pad. */
const ARP_OCTAVE_DEGREES = DEGREES_PER_OCTAVE;
/** Mixes the bar index into the seed so every bar has its own, repeatable random stream. */
const BAR_SEED_MULTIPLIER = 0x9e3779b1;

/** The key of a seed: its tonic in MIDI. One seed stays in one key. */
export function tonicOfSeed(seed: number): number {
  const rng = createRng(seed);
  return rng.pick(KEY_TONICS);
}

/** MIDI note of a scale degree counted from the tonic (degrees beyond 6 go up an octave). */
export function scaleNote(tonic: number, degree: number): number {
  const octave = Math.floor(degree / DEGREES_PER_OCTAVE);
  const stepIndex = degree - octave * DEGREES_PER_OCTAVE;
  return tonic + octave * SEMITONES_PER_OCTAVE + (MAJOR_SCALE_STEPS[stepIndex] ?? 0);
}

export function isInMajorScale(midi: number, tonic: number): boolean {
  const offset =
    (((midi - tonic) % SEMITONES_PER_OCTAVE) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
  return MAJOR_SCALE_STEPS.includes(offset);
}

export function generateBar(seed: number, barIndex: number): BarNote[] {
  const tonic = tonicOfSeed(seed);
  const progression = createRng(seed).pick(PROGRESSIONS);
  const root = progression[Math.abs(barIndex) % progression.length] ?? 0;
  const rng = createRng((seed ^ Math.imul(barIndex + 1, BAR_SEED_MULTIPLIER)) >>> 0);

  const notes: BarNote[] = CHORD_DEGREE_OFFSETS.map((offset) => ({
    midi: scaleNote(tonic, root + offset),
    startBeat: 0,
    beats: BEATS_PER_BAR,
    voice: "pad",
  }));
  for (let step = 0; step < ARP_STEPS_PER_BAR; step++) {
    if (rng.next() < ARP_REST_CHANCE) continue;
    const offset = rng.pick(CHORD_DEGREE_OFFSETS);
    notes.push({
      midi: scaleNote(tonic, root + offset + ARP_OCTAVE_DEGREES),
      startBeat: step * ARP_STEP_BEATS,
      beats: ARP_STEP_BEATS * 2,
      voice: "arp",
    });
  }
  return notes;
}

export interface TimerFunctions {
  setInterval(handler: () => void, milliseconds: number): unknown;
  clearInterval(handle: unknown): void;
}

export interface MusicOptions {
  seed?: number;
  tempoBpm?: number;
  /** How far ahead of the audio clock bars are scheduled, in seconds. */
  lookAheadSeconds?: number;
  /** How often the scheduler wakes up, in milliseconds. */
  tickMilliseconds?: number;
  timers?: TimerFunctions;
}

const DEFAULT_LOOK_AHEAD_SECONDS = 1.5;
const DEFAULT_TICK_MILLISECONDS = 250;
/** First bar starts this long after start(), so its first notes are not already late. */
const START_DELAY_SECONDS = 0.1;
const PAD_GAIN = 0.07;
const ARP_GAIN = 0.05;
const PAD_ATTACK_SECONDS = 1;
const PAD_RELEASE_SECONDS = 1.5;
const ARP_ATTACK_SECONDS = 0.04;
const ARP_RELEASE_SECONDS = 0.5;

const browserTimers: TimerFunctions = {
  setInterval: (handler, milliseconds) => setInterval(handler, milliseconds),
  clearInterval: (handle) => clearInterval(handle as ReturnType<typeof setInterval>),
};

export class Music {
  private timer: unknown = null;
  private running = false;
  private barIndex = 0;
  private nextBarTime = 0;
  private readonly seed: number;
  private readonly secondsPerBeat: number;
  private readonly lookAheadSeconds: number;
  private readonly tickMilliseconds: number;
  private readonly timers: TimerFunctions;

  constructor(
    private readonly synth: Synth,
    options: MusicOptions = {},
  ) {
    this.seed = options.seed ?? Math.floor(Math.random() * 0x7fffffff);
    this.secondsPerBeat = 60 / (options.tempoBpm ?? DEFAULT_TEMPO_BPM);
    this.lookAheadSeconds = options.lookAheadSeconds ?? DEFAULT_LOOK_AHEAD_SECONDS;
    this.tickMilliseconds = options.tickMilliseconds ?? DEFAULT_TICK_MILLISECONDS;
    this.timers = options.timers ?? browserTimers;
  }

  get isRunning(): boolean {
    return this.running;
  }

  /** Starts the loop; calling it again while running does nothing. */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.barIndex = 0;
    this.nextBarTime = this.synth.currentTime + START_DELAY_SECONDS;
    this.scheduleAhead();
    this.timer = this.timers.setInterval(() => this.scheduleAhead(), this.tickMilliseconds);
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;
    this.timers.clearInterval(this.timer);
    this.timer = null;
    this.synth.stopBus("music");
  }

  private scheduleAhead(): void {
    if (!this.running) return;
    const now = this.synth.currentTime;
    // After a pause or a late context start, skip the missed bars instead of playing them at once.
    if (this.nextBarTime < now) this.nextBarTime = now + START_DELAY_SECONDS;
    while (this.nextBarTime < now + this.lookAheadSeconds) {
      this.playBar(generateBar(this.seed, this.barIndex), this.nextBarTime);
      this.barIndex += 1;
      this.nextBarTime += BEATS_PER_BAR * this.secondsPerBeat;
    }
  }

  private playBar(notes: readonly BarNote[], barStart: number): void {
    for (const note of notes) {
      const isPad = note.voice === "pad";
      this.synth.playTone({
        note: note.midi,
        when: barStart + note.startBeat * this.secondsPerBeat,
        duration: note.beats * this.secondsPerBeat,
        type: isPad ? "sine" : "triangle",
        gain: isPad ? PAD_GAIN : ARP_GAIN,
        attack: isPad ? PAD_ATTACK_SECONDS : ARP_ATTACK_SECONDS,
        release: isPad ? PAD_RELEASE_SECONDS : ARP_RELEASE_SECONDS,
        bus: "music",
      });
    }
  }
}
