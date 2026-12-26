import { describe, expect, it } from "vitest";
import { AudioManager, type DocumentLike } from "../../../src/audio";
import { busNodes, createFakeContext } from "./fakeAudio";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

function fakeDocument() {
  const handlers = new Map<string, () => void>();
  const document: DocumentLike & { hidden: boolean } = {
    hidden: false,
    addEventListener: (type, listener) => void handlers.set(type, listener),
  };
  const fire = (type: string): void => handlers.get(type)?.();
  return { document, fire };
}

function setup() {
  const context = createFakeContext();
  const storage = memoryStorage();
  const manager = new AudioManager({
    storage,
    createContext: () => context,
    music: { timers: { setInterval: () => 1, clearInterval: () => undefined } },
  });
  return { context, storage, manager };
}

describe("AudioManager", () => {
  it("unlocks (resumes the context) on the first pointerdown", () => {
    const { context, manager } = setup();
    const { document, fire } = fakeDocument();
    manager.installListeners(document);
    expect(context.resumeCalls).toBe(0);
    fire("pointerdown");
    expect(context.resumeCalls).toBe(1);
  });

  it("suspends once when hidden and resumes once when visible again", () => {
    const { context, manager } = setup();
    const { document, fire } = fakeDocument();
    manager.installListeners(document);
    fire("pointerdown");
    const resumedBefore = context.resumeCalls;
    document.hidden = true;
    fire("visibilitychange");
    fire("visibilitychange");
    expect(context.suspendCalls).toBe(1);
    document.hidden = false;
    fire("visibilitychange");
    fire("visibilitychange");
    expect(context.resumeCalls).toBe(resumedBefore + 1);
    expect(context.suspendCalls).toBe(1);
  });

  it("applies settings to the gains: muted -> master 0, volumes kept", () => {
    const { context, manager } = setup();
    manager.unlock();
    const { master, music, sfx } = busNodes(context);
    manager.setMusicVolume(0.25);
    manager.setSfxVolume(0.75);
    expect(music.gain.calls.at(-1)?.value).toBe(0.25);
    expect(sfx.gain.calls.at(-1)?.value).toBe(0.75);
    manager.toggleMuted();
    expect(master.gain.calls.at(-1)?.value).toBe(0);
    manager.toggleMuted();
    expect(master.gain.calls.at(-1)?.value).toBe(1);
    expect(manager.getSettings()).toEqual({ muted: false, musicVolume: 0.25, sfxVolume: 0.75 });
  });

  it("persists settings and loads them in a new manager", () => {
    const { storage, manager } = setup();
    manager.setMusicVolume(0.1);
    manager.toggleMuted();
    const again = new AudioManager({ storage });
    expect(again.getSettings()).toEqual({ muted: true, musicVolume: 0.1, sfxVolume: 0.8 });
  });

  it("notifies listeners on a change until they unsubscribe", () => {
    const { manager } = setup();
    let calls = 0;
    const stop = manager.onSettingsChange(() => (calls += 1));
    manager.toggleMuted();
    stop();
    manager.toggleMuted();
    expect(calls).toBe(1);
  });

  it("plays event sounds, and pauses and resumes music with the pause overlay", () => {
    const { context, manager } = setup();
    manager.unlock();
    manager.playEvents([{ type: "rotate" }]);
    expect(context.oscillators).toHaveLength(1);
    manager.startMusic();
    expect(manager.music.isRunning).toBe(true);
    manager.pauseMusic();
    expect(manager.music.isRunning).toBe(false);
    manager.resumeMusic();
    expect(manager.music.isRunning).toBe(true);
    manager.stopMusic();
    manager.resumeMusic();
    expect(manager.music.isRunning).toBe(false);
  });

  it("works with no AudioContext at all", () => {
    const manager = new AudioManager({ storage: memoryStorage(), createContext: () => null });
    expect(() => {
      manager.unlock();
      manager.startMusic();
      manager.playEvents([{ type: "win" }]);
      manager.handleVisibilityChange(true);
      manager.handleVisibilityChange(false);
    }).not.toThrow();
  });
});
