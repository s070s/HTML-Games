// Sound effects: sim events (matched by their string type, unknown types ignored) become short
// synthesized sounds. Chain sounds rise in pitch with every consecutive chain step.

import type { Synth, ToneOptions } from "./synth";

export interface SfxEvent {
  type: string;
}

export const SEMITONES_PER_CHAIN_STEP = 2;
export const MAX_CHAIN_SEMITONES = 12;
const CHAIN_BASE_NOTE = 72;

/** MIDI note of a chain step: step 0 (or below) is the base, then up by a fixed amount, capped. */
export function chainPitch(step: number): number {
  const rise = Math.max(0, step) * SEMITONES_PER_CHAIN_STEP;
  return CHAIN_BASE_NOTE + Math.min(rise, MAX_CHAIN_SEMITONES);
}

/** One note of a sound: delay after the event, in seconds. */
interface Blip extends Omit<ToneOptions, "when"> {
  delay?: number;
}

type SoundRecipe = (sfx: Sfx) => Blip[];

const SOFT_TICK: Blip = { note: 84, duration: 0.02, type: "sine", gain: 0.12, release: 0.05 };
const DULL_TICK: Blip = { note: 52, duration: 0.03, type: "triangle", gain: 0.1, release: 0.06 };
const MAJOR_JINGLE_NOTES = [72, 76, 79, 84];
const FAIL_NOTES = [72, 69, 65, 60];

function sequence(notes: number[], step: number, extra: Omit<Blip, "note" | "delay">): Blip[] {
  return notes.map((note, index) => ({ note, delay: index * step, ...extra }));
}

const RECIPES = new Map<string, SoundRecipe>([
  ["rotate", () => [SOFT_TICK]],
  [
    "combo",
    (sfx) => {
      sfx.reset();
      return sequence([84, 91], 0.07, { duration: 0.12, type: "sine", gain: 0.18, release: 0.4 });
    },
  ],
  [
    "raise",
    () =>
      sequence([60, 64, 67, 72], 0.05, { duration: 0.08, type: "sine", gain: 0.1, release: 0.25 }),
  ],
  [
    "chain",
    (sfx) => [
      {
        note: chainPitch(sfx.nextChainStep()),
        duration: 0.12,
        type: "triangle",
        gain: 0.2,
        release: 0.35,
      },
    ],
  ],
  [
    "reverseWarn",
    () => sequence([48, 48], 0.12, { duration: 0.05, type: "square", gain: 0.08, release: 0.06 }),
  ],
  [
    "reverse",
    () => sequence([55, 50], 0.1, { duration: 0.1, type: "triangle", gain: 0.15, release: 0.2 }),
  ],
  [
    "booster",
    () => sequence([67, 74, 79], 0.06, { duration: 0.08, type: "sine", gain: 0.15, release: 0.3 }),
  ],
  ["bigClear", () => [{ note: 36, duration: 0.15, type: "sine", gain: 0.3, release: 0.5 }]],
  [
    "win",
    () =>
      sequence(MAJOR_JINGLE_NOTES, 0.14, {
        duration: 0.2,
        type: "triangle",
        gain: 0.2,
        release: 0.6,
      }),
  ],
  [
    "fail",
    () => sequence(FAIL_NOTES, 0.25, { duration: 0.25, type: "sine", gain: 0.16, release: 0.5 }),
  ],
  ["holdRejected", () => [DULL_TICK]],
  ["flipRejected", () => [DULL_TICK]],
  ["rotateRejected", () => [DULL_TICK]],
]);

export class Sfx {
  private chainStep = 0;

  constructor(private readonly synth: Synth) {}

  /** Plays the sound for one event; unknown event types are ignored. */
  playForEvent(event: SfxEvent): void {
    const recipe = RECIPES.get(event.type);
    if (!recipe) return;
    const now = this.synth.currentTime;
    for (const { delay = 0, ...tone } of recipe(this)) {
      this.synth.playTone({ ...tone, when: now + delay, bus: "sfx" });
    }
  }

  playForEvents(events: readonly SfxEvent[]): void {
    for (const event of events) this.playForEvent(event);
  }

  /** Back to the base pitch (a new session, or a combo that is not part of a chain). */
  reset(): void {
    this.chainStep = 0;
  }

  /** The step number of the chain event being played now; the next one is one higher. */
  nextChainStep(): number {
    const step = this.chainStep;
    this.chainStep += 1;
    return step;
  }
}
