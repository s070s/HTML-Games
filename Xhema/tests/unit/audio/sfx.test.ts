import { describe, expect, it } from "vitest";
import {
  MAX_CHAIN_SEMITONES,
  SEMITONES_PER_CHAIN_STEP,
  Sfx,
  chainPitch,
} from "../../../src/audio/sfx";
import { Synth } from "../../../src/audio/synth";
import { createFakeContext } from "./fakeAudio";

function setup() {
  const context = createFakeContext();
  const synth = new Synth(() => context, 1000);
  synth.resume();
  const sfx = new Sfx(synth);
  /** Frequencies of the oscillators started since the last call. */
  let seen = 0;
  const newFrequencies = (): number[] => {
    const fresh = context.oscillators.slice(seen).map((oscillator) => oscillator.frequency.value);
    seen = context.oscillators.length;
    return fresh;
  };
  return { context, sfx, newFrequencies };
}

describe("chainPitch", () => {
  it("uses the base pitch for step 0 and negative steps", () => {
    expect(chainPitch(0)).toBe(chainPitch(-4));
  });

  it("rises by semitonesPerChainStep per step", () => {
    expect(chainPitch(1) - chainPitch(0)).toBe(SEMITONES_PER_CHAIN_STEP);
    expect(chainPitch(2) - chainPitch(1)).toBe(SEMITONES_PER_CHAIN_STEP);
  });

  it("stops rising at maxChainSemitones", () => {
    expect(chainPitch(1000) - chainPitch(0)).toBe(MAX_CHAIN_SEMITONES);
    expect(chainPitch(1001)).toBe(chainPitch(1000));
  });
});

describe("Sfx.playForEvent", () => {
  const knownTypes = [
    "rotate",
    "combo",
    "raise",
    "chain",
    "reverseWarn",
    "reverse",
    "booster",
    "bigClear",
    "win",
    "fail",
    "holdRejected",
    "flipRejected",
    "rotateRejected",
  ];

  it.each(knownTypes)("plays a sound for %s", (type) => {
    const { context, sfx } = setup();
    sfx.playForEvent({ type });
    expect(context.oscillators.length).toBeGreaterThan(0);
  });

  it("ignores unknown event types and malformed events", () => {
    const { context, sfx } = setup();
    sfx.playForEvent({ type: "somethingNew" });
    sfx.playForEvent({ type: "step" });
    expect(context.oscillators).toHaveLength(0);
  });

  it("plays two quick blips for reverseWarn", () => {
    const { context, sfx } = setup();
    sfx.playForEvent({ type: "reverseWarn" });
    expect(context.oscillators).toHaveLength(2);
  });

  it("plays every event of a batch", () => {
    const { context, sfx } = setup();
    sfx.playForEvents([{ type: "rotate" }, { type: "unknown" }, { type: "holdRejected" }]);
    expect(context.oscillators).toHaveLength(2);
  });

  it("raises the pitch on consecutive chain events", () => {
    const { sfx, newFrequencies } = setup();
    sfx.playForEvent({ type: "chain" });
    const [first] = newFrequencies();
    sfx.playForEvent({ type: "chain" });
    const [second] = newFrequencies();
    expect(second).toBeGreaterThan(first ?? 0);
  });

  it("resets the chain step on a non-chain combo", () => {
    const { sfx, newFrequencies } = setup();
    sfx.playForEvent({ type: "chain" });
    const [first] = newFrequencies();
    sfx.playForEvent({ type: "chain" });
    newFrequencies();
    sfx.playForEvent({ type: "combo" });
    newFrequencies();
    sfx.playForEvent({ type: "chain" });
    expect(newFrequencies()[0]).toBe(first);
  });

  it("resets the chain step on reset()", () => {
    const { sfx, newFrequencies } = setup();
    sfx.playForEvent({ type: "chain" });
    const [first] = newFrequencies();
    sfx.playForEvent({ type: "chain" });
    newFrequencies();
    sfx.reset();
    sfx.playForEvent({ type: "chain" });
    expect(newFrequencies()[0]).toBe(first);
  });

  it("does not throw without a context", () => {
    const sfx = new Sfx(new Synth(() => null));
    expect(() => sfx.playForEvent({ type: "win" })).not.toThrow();
  });
});
