// Audio settings (mute and two volumes), saved under their own key, separate from the game save.

import type { StorageLike } from "../meta/miniSave";

export const AUDIO_SETTINGS_KEY = "xhema.audio";

export interface AudioSettings {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  musicVolume: 0.5,
  sfxVolume: 0.8,
};

/** A volume in 0..1; anything that is not a number gives the fallback. */
export function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

export function normaliseSettings(raw: unknown): AudioSettings {
  const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    muted: typeof source.muted === "boolean" ? source.muted : DEFAULT_AUDIO_SETTINGS.muted,
    musicVolume: clampVolume(source.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
    sfxVolume: clampVolume(source.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
  };
}

/** Missing, unreadable or broken data gives the defaults. */
export function loadAudioSettings(storage: StorageLike): AudioSettings {
  try {
    const text = storage.getItem(AUDIO_SETTINGS_KEY);
    return normaliseSettings(text === null ? null : JSON.parse(text));
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(storage: StorageLike, settings: AudioSettings): void {
  try {
    storage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(normaliseSettings(settings)));
  } catch {
    // Storage can be full or blocked; the settings then last for this session only.
  }
}

/** Muting keeps both volumes, so unmuting returns to the same loudness. */
export function toggleMute(settings: AudioSettings): AudioSettings {
  return { ...settings, muted: !settings.muted };
}
