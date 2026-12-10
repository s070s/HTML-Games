// A fake AudioContext for the audio tests: nodes are plain objects that record their calls.

import type {
  AudioContextLike,
  AudioParamLike,
  GainNodeLike,
  OscillatorLike,
} from "../../../src/audio/synth";

export interface FakeParam extends AudioParamLike {
  calls: { method: string; value: number; time: number }[];
}

function createParam(): FakeParam {
  const calls: FakeParam["calls"] = [];
  return {
    value: 0,
    calls,
    setValueAtTime(value, time) {
      calls.push({ method: "set", value, time });
    },
    linearRampToValueAtTime(value, time) {
      calls.push({ method: "ramp", value, time });
    },
  };
}

export interface FakeGain extends GainNodeLike {
  gain: FakeParam;
  destinations: unknown[];
}

export interface FakeOscillator extends OscillatorLike {
  frequency: FakeParam;
  startedAt: number | null;
  stoppedAt: number[];
  connectedTo: unknown[];
}

export interface FakeContext extends AudioContextLike {
  currentTime: number;
  gains: FakeGain[];
  oscillators: FakeOscillator[];
  resumeCalls: number;
  suspendCalls: number;
}

export function createFakeContext(): FakeContext {
  const context: FakeContext = {
    currentTime: 0,
    destination: { name: "destination" },
    gains: [],
    oscillators: [],
    resumeCalls: 0,
    suspendCalls: 0,
    createGain() {
      const node: FakeGain = {
        gain: createParam(),
        destinations: [],
        connect(destination) {
          node.destinations.push(destination);
        },
        disconnect() {},
      };
      context.gains.push(node);
      return node;
    },
    createOscillator() {
      const node: FakeOscillator = {
        type: "sine",
        frequency: createParam(),
        onended: null,
        startedAt: null,
        stoppedAt: [],
        connectedTo: [],
        connect(destination) {
          node.connectedTo.push(destination);
        },
        disconnect() {},
        start(when) {
          node.startedAt = when ?? 0;
        },
        stop(when) {
          node.stoppedAt.push(when ?? 0);
        },
      };
      context.oscillators.push(node);
      return node;
    },
    async resume() {
      context.resumeCalls += 1;
    },
    async suspend() {
      context.suspendCalls += 1;
    },
  };
  return context;
}

/** The gain nodes the synth creates first: master, then the music and sound buses. */
export function busNodes(context: FakeContext): {
  master: FakeGain;
  music: FakeGain;
  sfx: FakeGain;
} {
  const [master, music, sfx] = context.gains;
  if (!master || !music || !sfx) throw new Error("the synth has not created its gain nodes yet");
  return { master, music, sfx };
}
