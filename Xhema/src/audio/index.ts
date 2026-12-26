// The audio manager: owns the synth, the music, the sound effects and the settings. It unlocks the
// browser audio context on the first tap, pauses everything while the page is hidden and applies
// the saved volumes and mute.

import type { StorageLike } from "../meta/miniSave";
import {
  loadAudioSettings,
  normaliseSettings,
  saveAudioSettings,
  toggleMute,
  type AudioSettings,
} from "./audioSettings";
import { Music, type MusicOptions } from "./music";
import { Sfx, type SfxEvent } from "./sfx";
import { Synth, type ContextFactory } from "./synth";

export { loadAudioSettings, saveAudioSettings, type AudioSettings } from "./audioSettings";
export { Music } from "./music";
export { Sfx } from "./sfx";
export { Synth } from "./synth";

/** The part of `document` the manager needs. */
export interface DocumentLike {
  readonly hidden: boolean;
  addEventListener(
    type: string,
    listener: () => void,
    options?: { once?: boolean; capture?: boolean },
  ): void;
}

export interface AudioManagerOptions {
  storage: StorageLike;
  createContext?: ContextFactory;
  music?: MusicOptions;
}

export class AudioManager {
  readonly synth: Synth;
  readonly music: Music;
  readonly sfx: Sfx;
  private settings: AudioSettings;
  private readonly listeners = new Set<() => void>();
  /** True while a level or Endless session wants music (it may be paused meanwhile). */
  private musicWanted = false;
  private musicPaused = false;
  private pageHidden = false;

  constructor(private readonly options: AudioManagerOptions) {
    this.synth = new Synth(options.createContext);
    this.music = new Music(this.synth, options.music);
    this.sfx = new Sfx(this.synth);
    this.settings = loadAudioSettings(options.storage);
    this.applySettings();
  }

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  /** Calls the listener after every settings change; returns a function that removes it. */
  onSettingsChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  toggleMuted(): void {
    this.updateSettings(toggleMute(this.settings));
  }

  setMusicVolume(volume: number): void {
    this.updateSettings({ ...this.settings, musicVolume: volume });
  }

  setSfxVolume(volume: number): void {
    this.updateSettings({ ...this.settings, sfxVolume: volume });
  }

  /** The first user gesture lets the browser start audio. */
  unlock(): void {
    this.synth.resume();
    this.applySettings();
  }

  playEvents(events: readonly SfxEvent[]): void {
    this.sfx.playForEvents(events);
  }

  /** A level or Endless session starts: music from the beginning, chain pitch back to the base. */
  startMusic(): void {
    this.sfx.reset();
    this.musicWanted = true;
    this.musicPaused = false;
    this.music.start();
  }

  /** A screen without gameplay: no music. */
  stopMusic(): void {
    this.musicWanted = false;
    this.musicPaused = false;
    this.music.stop();
  }

  /** The pause overlay opens: music stops until resumeMusic. */
  pauseMusic(): void {
    if (!this.musicWanted || this.musicPaused) return;
    this.musicPaused = true;
    this.music.stop();
  }

  resumeMusic(): void {
    if (!this.musicWanted || !this.musicPaused) return;
    this.musicPaused = false;
    this.music.start();
  }

  /** Page hidden: suspend the context; visible again: resume it (once per change). */
  handleVisibilityChange(hidden: boolean): void {
    if (hidden === this.pageHidden) return;
    this.pageHidden = hidden;
    if (hidden) this.synth.suspend();
    else this.synth.resume();
  }

  /** Hooks the first pointerdown (browser autoplay rule) and page visibility changes. */
  installListeners(target: DocumentLike): void {
    target.addEventListener("pointerdown", () => this.unlock(), { once: true, capture: true });
    target.addEventListener("visibilitychange", () => this.handleVisibilityChange(target.hidden));
    this.handleVisibilityChange(target.hidden);
  }

  private updateSettings(next: AudioSettings): void {
    this.settings = normaliseSettings(next);
    saveAudioSettings(this.options.storage, this.settings);
    this.applySettings();
    for (const listener of [...this.listeners]) listener();
  }

  private applySettings(): void {
    this.synth.setMasterGain(this.settings.muted ? 0 : 1);
    this.synth.setMusicGain(this.settings.musicVolume);
    this.synth.setSfxGain(this.settings.sfxVolume);
  }
}

let sharedAudio: AudioManager | null = null;

/** The screens (HUD, pause overlay, title) reach the app's one manager through this. */
export function setSharedAudio(manager: AudioManager | null): void {
  sharedAudio = manager;
}

export function getSharedAudio(): AudioManager | null {
  return sharedAudio;
}
