import { describe, expect, it } from "vitest";
import {
  AUDIO_SETTINGS_KEY,
  DEFAULT_AUDIO_SETTINGS,
  clampVolume,
  loadAudioSettings,
  normaliseSettings,
  saveAudioSettings,
  toggleMute,
} from "../../../src/audio/audioSettings";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

describe("audio settings", () => {
  it("has the documented defaults", () => {
    expect(DEFAULT_AUDIO_SETTINGS).toEqual({ muted: false, musicVolume: 0.5, sfxVolume: 0.8 });
  });

  it("clamps volumes to 0..1 and replaces non-numbers with the fallback", () => {
    expect(clampVolume(2, 0.5)).toBe(1);
    expect(clampVolume(-1, 0.5)).toBe(0);
    expect(clampVolume("loud", 0.5)).toBe(0.5);
    expect(clampVolume(Number.NaN, 0.3)).toBe(0.3);
    expect(normaliseSettings({ musicVolume: 9, sfxVolume: -9 })).toEqual({
      muted: false,
      musicVolume: 1,
      sfxVolume: 0,
    });
  });

  it("falls back to defaults for missing or bad data", () => {
    expect(loadAudioSettings(memoryStorage())).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(loadAudioSettings(memoryStorage({ [AUDIO_SETTINGS_KEY]: "{not json" }))).toEqual(
      DEFAULT_AUDIO_SETTINGS,
    );
    expect(loadAudioSettings(memoryStorage({ [AUDIO_SETTINGS_KEY]: "42" }))).toEqual(
      DEFAULT_AUDIO_SETTINGS,
    );
    const throwing = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(loadAudioSettings(throwing)).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(() => saveAudioSettings(throwing, DEFAULT_AUDIO_SETTINGS)).not.toThrow();
  });

  it("saves and loads under its own key", () => {
    const storage = memoryStorage();
    const settings = { muted: true, musicVolume: 0.2, sfxVolume: 0.9 };
    saveAudioSettings(storage, settings);
    expect([...storage.data.keys()]).toEqual(["xhema.audio"]);
    expect(loadAudioSettings(storage)).toEqual(settings);
  });

  it("keeps the volumes when muting and unmuting", () => {
    const settings = { muted: false, musicVolume: 0.3, sfxVolume: 0.6 };
    const muted = toggleMute(settings);
    expect(muted).toEqual({ ...settings, muted: true });
    expect(toggleMute(muted)).toEqual(settings);
  });
});
