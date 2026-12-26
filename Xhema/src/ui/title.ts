// Title screen: logo, Play (level list) and Endless (available from the start).

import "./hud.css";
import "./screens.css";
import { button, muteButton, overlay } from "./pause";

export interface TitleActions {
  onPlay: () => void;
  onEndless: () => void;
}

function paragraph(className: string, text: string): HTMLParagraphElement {
  const node = document.createElement("p");
  node.className = className;
  node.textContent = text;
  return node;
}

export function showTitle(
  parent: HTMLElement,
  endlessBest: number,
  actions: TitleActions,
): HTMLDivElement {
  const buttons = document.createElement("div");
  buttons.className = "panel-buttons";
  buttons.append(button("Play", actions.onPlay), button("Endless", actions.onEndless, true));
  const root = overlay(parent, "", [
    paragraph("subtitle", "Flip. Link. Raise. Chain."),
    buttons,
    paragraph(
      "small-note",
      endlessBest > 0
        ? `Endless best: ${endlessBest}`
        : "Tap a tile to turn it. Hold a belt to pause it.",
    ),
  ]);
  const heading = root.querySelector("h2");
  if (heading) {
    heading.className = "title-logo";
    heading.textContent = "Xhema";
  }
  const mute = muteButton("round-button title-mute");
  if (mute) root.appendChild(mute);
  return root;
}
