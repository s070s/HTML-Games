// Results screens: level win/fail with stars animating in, and the Endless run-over screen.

import "./screens.css";
import { formatTime } from "./hud";
import type { PlayResult } from "./flow";
import { button, overlay } from "./pause";

const FAIL_TEXT: Record<string, string> = {
  time: "Time is up",
  layerFull: "The layer is full",
  shields: "No shields left",
};

function line(className: string, text: string): HTMLDivElement {
  const node = document.createElement("div");
  node.className = className;
  node.textContent = text;
  return node;
}

function starRow(stars: number): HTMLDivElement {
  const row = document.createElement("div");
  row.className = "stars";
  for (let index = 1; index <= 3; index++) {
    const star = document.createElement("span");
    star.className = index <= stars ? "star earned" : "star";
    star.textContent = "★";
    row.appendChild(star);
  }
  return row;
}

export interface ResultActions {
  onNext: (() => void) | null;
  onRetry: () => void;
  onBack: () => void;
}

export function showLevelResults(
  parent: HTMLElement,
  result: PlayResult,
  best: number,
  actions: ResultActions,
): HTMLDivElement {
  const buttons = document.createElement("div");
  buttons.className = "panel-buttons";
  if (actions.onNext) buttons.appendChild(button("Next", actions.onNext));
  buttons.append(
    button("Retry", actions.onRetry, actions.onNext !== null),
    button("Levels", actions.onBack, true),
  );
  const title = result.won ? "Level clear!" : (FAIL_TEXT[result.reason ?? ""] ?? "Try again");
  return overlay(parent, title, [
    starRow(result.won ? result.stars : 0),
    line("result-score", String(result.score)),
    line(
      "small-note",
      result.score >= best && result.score > 0 ? "New personal best!" : `Best: ${best}`,
    ),
    buttons,
  ]);
}

export function showEndlessOver(
  parent: HTMLElement,
  result: PlayResult,
  best: number,
  actions: { onRetry: () => void; onBack: () => void },
): HTMLDivElement {
  const buttons = document.createElement("div");
  buttons.className = "panel-buttons";
  buttons.append(button("Play again", actions.onRetry), button("Title", actions.onBack, true));
  return overlay(parent, "Run over", [
    line("result-score", String(result.score)),
    line("small-note", `Time ${formatTime(result.seconds)}`),
    line(
      "small-note",
      result.score >= best && result.score > 0 ? "New Endless best!" : `Best: ${best}`,
    ),
    buttons,
  ]);
}

export function showError(
  parent: HTMLElement,
  message: string,
  onBack: () => void,
): HTMLDivElement {
  const buttons = document.createElement("div");
  buttons.className = "panel-buttons";
  buttons.appendChild(button("Back", onBack, true));
  return overlay(parent, "Level data problem", [line("error-text", message), buttons]);
}
