// HUD above the board: time (or shields in Endless), score, goal chips and the fixed-layer fill
// meter, plus the pause button. DOM nodes are built once; each frame only changed text is set.

import "./hud.css";
import "./screens.css";
import { coverage } from "../core/fixedLayer";
import { goalMet, type Goal } from "../core/level";
import { blockersLeft, capacityOf, timeLeft, type Sim } from "../core/sim";
import type { Rect } from "../render/layout";
import { PALETTE } from "../render/tiles";
import { muteButton } from "./pause";

/** The meter turns red from this share of the capacity. */
export const METER_DANGER_SHARE = 0.8;

export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  return `${minutes}:${String(whole % 60).padStart(2, "0")}`;
}

export function goalText(goal: Goal, sim: Sim, index: number): string {
  if (goal.kind === "score")
    return `Score ${Math.min(sim.score.score, goal.target)}/${goal.target}`;
  if (goal.kind === "clearBlockers") return `Blockers left ${blockersLeft(sim.board)}`;
  const made = Math.min(sim.goals.combos[index] ?? 0, goal.count);
  const typeName = goal.type !== undefined ? ` ${PALETTE.types[goal.type]?.name ?? ""}` : "";
  const size = goal.minSize !== undefined ? ` of ${goal.minSize}+` : "";
  return `${made}/${goal.count}${typeName} combos${size}`;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  parent?: HTMLElement,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  parent?.appendChild(node);
  return node;
}

/** Sets text only when it changed (no layout work on quiet frames). */
function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

export class Hud {
  readonly root: HTMLDivElement;
  private readonly timeLabel: HTMLSpanElement;
  private readonly timeValue: HTMLSpanElement;
  private readonly scoreValue: HTMLSpanElement;
  private readonly goals: HTMLDivElement;
  private readonly tutorial: HTMLDivElement;
  private readonly meterFill: HTMLDivElement;
  private readonly meterText: HTMLSpanElement;
  private goalChips: HTMLSpanElement[] = [];
  private lastMeterWidth = "";

  constructor(parent: HTMLElement, onPause: () => void) {
    this.root = element("div", "hud", parent);
    const top = element("div", "hud-top", this.root);
    const pause = element("button", "round-button", top);
    pause.type = "button";
    pause.textContent = "II";
    pause.setAttribute("aria-label", "Pause");
    pause.addEventListener("click", onPause);
    const mute = muteButton("round-button");
    if (mute) top.appendChild(mute);
    const timeBox = element("div", "hud-box", top);
    this.timeLabel = element("span", "hud-label", timeBox);
    this.timeValue = element("span", "hud-value", timeBox);
    const scoreBox = element("div", "hud-box", top);
    setText(element("span", "hud-label", scoreBox), "Score");
    this.scoreValue = element("span", "hud-value", scoreBox);
    this.tutorial = element("div", "tutorial", this.root);
    this.tutorial.hidden = true;
    this.goals = element("div", "hud-goals", this.root);
    const meter = element("div", "hud-meter", this.root);
    setText(element("span", "", meter), "Layer");
    const track = element("div", "meter-track", meter);
    this.meterFill = element("div", "meter-fill", track);
    this.meterText = element("span", "", meter);
  }

  place(rect: Rect): void {
    const style = this.root.style;
    style.left = `${rect.x}px`;
    style.top = `${rect.y}px`;
    style.width = `${rect.width}px`;
    style.height = `${rect.height}px`;
  }

  /** One-line tutorial prompt, shown in the HUD so it never covers the board. */
  setTutorial(text: string | undefined): void {
    this.tutorial.hidden = !text;
    setText(this.tutorial, text ?? "");
  }

  /** Rebuilds the goal chips for a new level. */
  setGoals(goals: readonly Goal[], endless: boolean): void {
    this.goals.replaceChildren();
    this.goalChips = endless ? [] : goals.map(() => element("span", "goal-chip", this.goals));
    setText(this.timeLabel, endless ? "Shields" : "Time");
  }

  update(sim: Sim): void {
    const endless = sim.options.endless !== undefined;
    if (endless) {
      setText(
        this.timeValue,
        "◆".repeat(sim.shields) +
          "◇".repeat(Math.max(0, (sim.options.endless?.shields ?? 0) - sim.shields)),
      );
    } else {
      const left = timeLeft(sim);
      setText(this.timeValue, formatTime(left));
      this.timeValue.classList.toggle("low", left <= 10);
    }
    setText(this.scoreValue, String(sim.score.score));
    sim.level.goals.forEach((goal, index) => {
      const chip = this.goalChips[index];
      if (!chip) return;
      setText(chip, goalText(goal, sim, index));
      const met = goalMet(goal, index, sim.goals, {
        score: sim.score.score,
        blockersLeft: blockersLeft(sim.board),
      });
      chip.classList.toggle("done", met);
    });
    const covered = coverage(sim.fixed);
    const capacity = capacityOf(sim);
    const width = `${Math.min(100, (covered / capacity) * 100).toFixed(1)}%`;
    if (width !== this.lastMeterWidth) {
      this.meterFill.style.width = width;
      this.lastMeterWidth = width;
    }
    this.meterFill.classList.toggle("danger", covered >= capacity * METER_DANGER_SHARE);
    setText(this.meterText, `${covered}/${capacity}`);
  }

  destroy(): void {
    this.root.remove();
  }
}
