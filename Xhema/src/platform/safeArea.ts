// Reads the notch and home-bar insets (CSS env(safe-area-inset-*)) through a hidden probe.

import type { Insets } from "../render/layout";

let probe: HTMLDivElement | null = null;

function getProbe(): HTMLDivElement {
  if (probe) return probe;
  probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;" +
    "padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  document.body.appendChild(probe);
  return probe;
}

export function readSafeArea(): Insets {
  const style = getComputedStyle(getProbe());
  const read = (value: string) => Number.parseFloat(value) || 0;
  return {
    top: read(style.paddingTop),
    right: read(style.paddingRight),
    bottom: read(style.paddingBottom),
    left: read(style.paddingLeft),
  };
}
