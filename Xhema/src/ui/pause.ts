// Pause overlay: resume, restart, quit and the sound settings. The session stops the simulation
// while it is open, and the music stops with it.

import "./hud.css";
import { getSharedAudio } from "../audio";

export interface PauseActions {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

export function button(label: string, onClick: () => void, secondary = false): HTMLButtonElement {
  const node = document.createElement("button");
  node.type = "button";
  node.className = secondary ? "pill-button secondary" : "pill-button";
  node.textContent = label;
  node.addEventListener("click", onClick);
  return node;
}

export function overlay(
  parent: HTMLElement,
  title: string,
  content: HTMLElement[],
): HTMLDivElement {
  const root = document.createElement("div");
  root.className = "overlay";
  const panel = document.createElement("div");
  panel.className = "panel";
  const heading = document.createElement("h2");
  heading.textContent = title;
  panel.append(heading, ...content);
  root.appendChild(panel);
  parent.appendChild(root);
  return root;
}

/** Speaker button that mutes and unmutes all sound; null when the app has no audio. */
export function muteButton(className: string): HTMLButtonElement | null {
  const audio = getSharedAudio();
  if (!audio) return null;
  const node = document.createElement("button");
  node.type = "button";
  node.className = className;
  const refresh = (): void => {
    const muted = audio.getSettings().muted;
    node.textContent = muted ? "🔇" : "🔊";
    node.setAttribute("aria-label", muted ? "Unmute" : "Mute");
    node.setAttribute("aria-pressed", String(muted));
  };
  const stopListening = audio.onSettingsChange(() => {
    // The screen that owned this button may be gone; stop updating it then.
    if (node.isConnected) refresh();
    else stopListening();
  });
  node.addEventListener("click", () => audio.toggleMuted());
  refresh();
  return node;
}

function volumeSlider(
  id: string,
  labelText: string,
  value: number,
  onChange: (volume: number) => void,
): HTMLDivElement {
  const row = document.createElement("div");
  row.className = "slider-row";
  const label = document.createElement("label");
  label.htmlFor = id;
  label.textContent = labelText;
  const slider = document.createElement("input");
  slider.type = "range";
  slider.id = id;
  slider.min = "0";
  slider.max = "1";
  slider.step = "0.05";
  slider.value = String(value);
  slider.addEventListener("input", () => onChange(Number(slider.value)));
  row.append(label, slider);
  return row;
}

function soundSettings(): HTMLElement[] {
  const audio = getSharedAudio();
  if (!audio) return [];
  const settings = audio.getSettings();
  return [
    volumeSlider("music-volume", "Music", settings.musicVolume, (volume) =>
      audio.setMusicVolume(volume),
    ),
    volumeSlider("sound-volume", "Sound", settings.sfxVolume, (volume) =>
      audio.setSfxVolume(volume),
    ),
  ];
}

export function showPause(parent: HTMLElement, actions: PauseActions): HTMLDivElement {
  const audio = getSharedAudio();
  audio?.pauseMusic();
  const buttons = document.createElement("div");
  buttons.className = "panel-buttons";
  buttons.append(
    button("Resume", () => {
      audio?.resumeMusic();
      actions.onResume();
    }),
    button("Restart", actions.onRestart, true),
    button("Quit", actions.onQuit, true),
  );
  return overlay(parent, "Paused", [...soundSettings(), buttons]);
}
