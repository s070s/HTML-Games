import { describe, expect, it } from "vitest";
import { Synth, browserContextFactory, noteToFrequency } from "../../../src/audio/synth";
import { busNodes, createFakeContext } from "./fakeAudio";

function startedSynth(maxVoices?: number) {
  const context = createFakeContext();
  const synth = new Synth(() => context, maxVoices);
  synth.resume();
  return { context, synth };
}

describe("noteToFrequency", () => {
  it("maps A4 and A5", () => {
    expect(noteToFrequency(69)).toBeCloseTo(440, 2);
    expect(noteToFrequency(81)).toBeCloseTo(880, 2);
  });

  it("clamps out-of-range input to 0..127", () => {
    expect(noteToFrequency(-50)).toBe(noteToFrequency(0));
    expect(noteToFrequency(500)).toBe(noteToFrequency(127));
    expect(Number.isFinite(noteToFrequency(Number.NaN))).toBe(true);
  });
});

describe("Synth without a context", () => {
  it("never throws when the factory gives no context", () => {
    const synth = new Synth(() => null);
    expect(() => {
      synth.playTone({ note: 60, duration: 1 });
      synth.resume();
      synth.suspend();
      synth.setMasterGain(0.5);
      synth.setMusicGain(0.5);
      synth.setSfxGain(0.5);
      synth.stopBus("music");
    }).not.toThrow();
    expect(synth.currentTime).toBe(0);
  });

  it("never throws when the factory throws", () => {
    const synth = new Synth(() => {
      throw new Error("no audio here");
    });
    expect(() => synth.resume()).not.toThrow();
    expect(() => synth.playTone({ note: 60, duration: 1 })).not.toThrow();
  });

  it("browserContextFactory returns null without window.AudioContext", () => {
    expect(browserContextFactory()).toBeNull();
  });

  it("drops a tone played before resume()", () => {
    const context = createFakeContext();
    const synth = new Synth(() => context);
    synth.playTone({ note: 60, duration: 1 });
    expect(context.oscillators).toHaveLength(0);
  });
});

describe("Synth voices", () => {
  it("plays a tone with the right frequency, envelope and bus", () => {
    const { context, synth } = startedSynth();
    context.currentTime = 2;
    synth.playTone({ note: 69, duration: 1, gain: 0.5, attack: 0.1, release: 0.4, bus: "music" });
    const [oscillator] = context.oscillators;
    expect(oscillator?.frequency.value).toBeCloseTo(440, 2);
    expect(oscillator?.startedAt).toBe(2);
    expect(oscillator?.stoppedAt[0]).toBeGreaterThan(3.4);
    const envelope = context.gains[3];
    expect(envelope?.gain.calls[1]).toEqual({ method: "ramp", value: 0.5, time: 2.1 });
    expect(envelope?.destinations).toEqual([busNodes(context).music]);
  });

  it("uses the sfx bus by default and honours when", () => {
    const { context, synth } = startedSynth();
    synth.playTone({ note: 60, duration: 1, when: 5 });
    expect(context.oscillators[0]?.startedAt).toBe(5);
    expect(context.gains[3]?.destinations).toEqual([busNodes(context).sfx]);
  });

  it("stops the oldest voice when over the cap", () => {
    const { context, synth } = startedSynth(3);
    for (let note = 60; note < 64; note++) synth.playTone({ note, duration: 10 });
    expect(synth.voiceCount).toBe(3);
    expect(context.oscillators[0]?.stoppedAt).toHaveLength(2);
    expect(context.oscillators[1]?.stoppedAt).toHaveLength(1);
  });

  it("releases a voice when its oscillator ends", () => {
    const { context, synth } = startedSynth();
    synth.playTone({ note: 60, duration: 1 });
    expect(synth.voiceCount).toBe(1);
    context.oscillators[0]?.onended?.();
    expect(synth.voiceCount).toBe(0);
  });

  it("stopBus cuts only that bus", () => {
    const { synth } = startedSynth();
    synth.playTone({ note: 60, duration: 5, bus: "music" });
    synth.playTone({ note: 62, duration: 5, bus: "sfx" });
    synth.stopBus("music");
    expect(synth.voiceCount).toBe(1);
  });
});

describe("Synth gains and lifecycle", () => {
  it("clamps the master gain to 0..1, also before the context exists", () => {
    const context = createFakeContext();
    const synth = new Synth(() => context);
    synth.setMasterGain(5);
    synth.resume();
    const { master } = busNodes(context);
    expect(master.gain.value).toBe(1);
    synth.setMasterGain(-3);
    expect(master.gain.calls.at(-1)?.value).toBe(0);
    synth.setMasterGain(0.4);
    expect(master.gain.calls.at(-1)?.value).toBe(0.4);
  });

  it("feeds the music and sfx buses into the master gain", () => {
    const { context, synth } = startedSynth();
    const { master, music, sfx } = busNodes(context);
    expect(master.destinations).toEqual([context.destination]);
    expect(music.destinations).toEqual([master]);
    expect(sfx.destinations).toEqual([master]);
    synth.setMusicGain(2);
    synth.setSfxGain(-1);
    expect(music.gain.calls.at(-1)?.value).toBe(1);
    expect(sfx.gain.calls.at(-1)?.value).toBe(0);
  });

  it("calls resume and suspend on the context", () => {
    const { context, synth } = startedSynth();
    expect(context.resumeCalls).toBe(1);
    synth.suspend();
    expect(context.suspendCalls).toBe(1);
  });

  it("survives a context whose resume rejects", async () => {
    const context = createFakeContext();
    context.resume = () => Promise.reject(new Error("blocked"));
    const synth = new Synth(() => context);
    expect(() => synth.resume()).not.toThrow();
    await Promise.resolve();
  });
});
