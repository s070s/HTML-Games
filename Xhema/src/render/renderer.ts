// The frame loop and canvas sizing. The loop runs on requestAnimationFrame, stops while the tab
// or app is hidden and resumes without a huge time step; the canvas matches the viewport at the
// device pixel ratio (capped at 2 to save memory and fill rate on phones).

export const MAX_PIXEL_RATIO = 2;
/** Longest frame step passed on, so a stall never fast-forwards the game. */
export const MAX_FRAME_MS = 100;

export type FrameHandler = (deltaMs: number, now: number) => void;

export class FrameLoop {
  private handle = 0;
  private lastTime: number | null = null;
  private running = false;

  constructor(private readonly onFrame: FrameHandler) {
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = null;
    if (!document.hidden) this.handle = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.handle);
  }

  destroy(): void {
    this.stop();
    document.removeEventListener("visibilitychange", this.onVisibility);
  }

  private readonly tick = (now: number): void => {
    if (!this.running) return;
    const delta = this.lastTime === null ? 0 : Math.min(now - this.lastTime, MAX_FRAME_MS);
    this.lastTime = now;
    this.onFrame(delta, now);
    this.handle = requestAnimationFrame(this.tick);
  };

  private readonly onVisibility = (): void => {
    cancelAnimationFrame(this.handle);
    // Coming back: forget the old timestamp so the hidden time is not replayed.
    this.lastTime = null;
    if (this.running && !document.hidden) this.handle = requestAnimationFrame(this.tick);
  };
}

/** Sizes the canvas backing store to its CSS size x pixel ratio; returns the ratio used. */
export function fitCanvas(canvas: HTMLCanvasElement, width: number, height: number): number {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const pixelWidth = Math.round(width * pixelRatio);
  const pixelHeight = Math.round(height * pixelRatio);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  return pixelRatio;
}
