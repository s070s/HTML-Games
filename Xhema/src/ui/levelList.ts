// Level list (temporary until the world map in P5): numbered buttons with stars, locked ones off.

import "./screens.css";
import type { LevelData } from "../core/level";
import type { MiniSave } from "../meta/miniSave";
import { button, overlay } from "./pause";

export function starText(stars: number): string {
  return "★".repeat(stars) + "☆".repeat(3 - stars);
}

export function showLevelList(
  parent: HTMLElement,
  levels: readonly LevelData[],
  save: MiniSave,
  onPick: (index: number) => void,
  onBack: () => void,
): HTMLDivElement {
  const grid = document.createElement("div");
  grid.className = "level-grid";
  levels.forEach((level, index) => {
    const node = document.createElement("button");
    node.type = "button";
    node.className = "level-button";
    node.dataset.levelIndex = String(index);
    const unlocked = index < save.unlocked;
    node.disabled = !unlocked;
    const stars = save.levels[level.id]?.stars ?? 0;
    node.innerHTML = "";
    node.append(String(index + 1));
    const small = document.createElement("small");
    small.textContent = unlocked ? starText(stars) : "locked";
    node.appendChild(small);
    node.addEventListener("click", () => onPick(index));
    grid.appendChild(node);
  });
  const back = document.createElement("div");
  back.className = "panel-buttons";
  back.appendChild(button("Back", onBack, true));
  return overlay(parent, "Chapter 1", [grid, back]);
}
