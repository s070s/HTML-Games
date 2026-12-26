import { describe, expect, it } from "vitest";
import {
  BEATS_PER_BAR,
  DEFAULT_TEMPO_BPM,
  Music,
  generateBar,
  isInMajorScale,
  tonicOfSeed,
  type TimerFunctions,
} from "../../../src/audio/music";
import { Synth } from "../../../src/audio/synth";
import { createFakeContext } from "./fakeAudio";

const SEED_COUNT = 50;
const BAR_COUNT = 16;

describe("generateBar", () => {
  it("keeps every note in the major scale of the seed's key", () => {
    for (let seed = 0; seed < SEED_COUNT; seed++) {
      const tonic = tonicOfSeed(seed);
      for (let bar = 0; bar < BAR_COUNT; bar++) {
        for (const note of generateBar(seed, bar)) {
          expect(isInMajorScale(note.midi, tonic)).toBe(true);
        }
      }
    }
  });

  it("is deterministic for the same seed and bar", () => {
    expect(generateBar(7, 3)).toEqual(generateBar(7, 3));
  });

  it("differs between seeds and bars overall", () => {
    const first = JSON.stringify(generateBar(1, 0));
    const others = [generateBar(2, 0), generateBar(1, 1), generateBar(3, 5)].map((bar) =>
      JSON.stringify(bar),
    );
    expect(others.some((other) => other !== first)).toBe(true);
  });

  it("starts every note inside the bar and has pads and arpeggio notes", () => {
    const notes = generateBar(11, 0);
    for (const note of notes) {
      expect(note.startBeat).toBeGreaterThanOrEqual(0);
      expect(note.startBeat).toBeLessThan(BEATS_PER_BAR);
    }
    expect(notes.filter((note) => note.voice === "pad")).toHaveLength(3);
  });

  it("handles odd seeds and bar indexes without throwing", () => {
    expect(() => generateBar(Number.NaN, -3)).not.toThrow();
    expect(() => generateBar(-5, 1e9)).not.toThrow();
  });
});

function fakeTimers() {
  const handlers = new Map<number, () => void>();
  let nextHandle = 1;
  const timers: TimerFunctions = {
    setInterval: (handler) => {
      handlers.set(nextHandle, handler);
      return nextHandle++;
    },
    clearInterval: (handle) => void handlers.delete(handle as number),
  };
  return { timers, handlers, tick: () => handlers.forEach((handler) => handler()) };
}

function setup() {
  const context = createFakeContext();
  const synth = new Synth(() => context, 1000);
  synth.resume();
  const fake = fakeTimers();
  const music = new Music(synth, { seed: 5, timers: fake.timers });
  return { context, synth, music, ...fake };
}

describe("Music player", () => {
  it("uses a calm tempo", () => {
    expect(DEFAULT_TEMPO_BPM).toBeGreaterThanOrEqual(70);
    expect(DEFAULT_TEMPO_BPM).toBeLessThanOrEqual(90);
  });

  it("schedules the first bars on start and more as the clock advances", () => {
    const { context, music, tick } = setup();
    music.start();
    const afterStart = context.oscillators.length;
    expect(afterStart).toBeGreaterThan(0);
    context.currentTime += 3;
    tick();
    expect(context.oscillators.length).toBeGreaterThan(afterStart);
  });

  it("start twice schedules once", () => {
    const { context, music, handlers } = setup();
    music.start();
    const count = context.oscillators.length;
    music.start();
    expect(context.oscillators).toHaveLength(count);
    expect(handlers.size).toBe(1);
  });

  it("stop schedules nothing more and clears the timer", () => {
    const { context, music, handlers, tick } = setup();
    music.start();
    music.stop();
    const count = context.oscillators.length;
    context.currentTime += 10;
    tick();
    expect(context.oscillators).toHaveLength(count);
    expect(handlers.size).toBe(0);
    expect(music.isRunning).toBe(false);
  });

  it("can start again after a stop", () => {
    const { context, music } = setup();
    music.start();
    music.stop();
    const count = context.oscillators.length;
    music.start();
    expect(context.oscillators.length).toBeGreaterThan(count);
  });

  it("does not throw before the context exists", () => {
    const synth = new Synth(() => null);
    const music = new Music(synth, { timers: fakeTimers().timers });
    expect(() => music.start()).not.toThrow();
  });
});
