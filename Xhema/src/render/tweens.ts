// Allocation-free tween system: a fixed pool of reusable Tween objects, keyed by string.
// Nothing here allocates after construction, so animations never cause garbage collection hitches.

export type Easing = (t: number) => number;

export const TWEEN_DATA_SLOTS = 6;

const BACK_OVERSHOOT = 1.70158;
const BACK_OVERSHOOT_PLUS_ONE = BACK_OVERSHOOT + 1;

// Returns 0 or 1 for out-of-range input, otherwise null so the easing computes its curve.
// Handling the endpoints here keeps them exact despite floating point rounding.
function endpointValue(t: number): number | null {
  if (t <= 0) {
    return 0;
  }
  if (t >= 1) {
    return 1;
  }
  return null;
}

const linear: Easing = (t) => endpointValue(t) ?? t;

const easeOutCubic: Easing = (t) => {
  const endpoint = endpointValue(t);
  if (endpoint !== null) {
    return endpoint;
  }
  const inverse = 1 - t;
  return 1 - inverse * inverse * inverse;
};

const easeInOutQuad: Easing = (t) => {
  const endpoint = endpointValue(t);
  if (endpoint !== null) {
    return endpoint;
  }
  if (t < 0.5) {
    return 2 * t * t;
  }
  const shifted = -2 * t + 2;
  return 1 - (shifted * shifted) / 2;
};

const easeOutBack: Easing = (t) => {
  const endpoint = endpointValue(t);
  if (endpoint !== null) {
    return endpoint;
  }
  const shifted = t - 1;
  return (
    1 + BACK_OVERSHOOT_PLUS_ONE * shifted * shifted * shifted + BACK_OVERSHOOT * shifted * shifted
  );
};

export const EASINGS: {
  linear: Easing;
  easeOutCubic: Easing;
  easeInOutQuad: Easing;
  easeOutBack: Easing;
} = { linear, easeOutCubic, easeInOutQuad, easeOutBack };

export interface Tween {
  key: string; // e.g. "flip:42" (one live tween per key)
  kind: string; // e.g. "turn", "raise", "float"
  start: number; // ms timestamp
  duration: number; // ms, > 0
  data: number[]; // fixed length TWEEN_DATA_SLOTS, free use (x, y, value...)
  text: string; // free use (floating score text), "" by default
  active: boolean;
}

function createTween(): Tween {
  return {
    key: "",
    kind: "",
    start: 0,
    duration: 1,
    data: new Array<number>(TWEEN_DATA_SLOTS).fill(0),
    text: "",
    active: false,
  };
}

export class TweenPool {
  private readonly tweens: Tween[] = [];
  private readonly activeByKey = new Map<string, Tween>();

  constructor(capacity: number) {
    if (!(capacity >= 1)) {
      throw new Error(`TweenPool capacity must be at least 1, got ${capacity}`);
    }
    for (let index = 0; index < capacity; index += 1) {
      this.tweens.push(createTween());
    }
  }

  get activeCount(): number {
    return this.activeByKey.size;
  }

  start(
    key: string,
    kind: string,
    now: number,
    duration: number,
    data?: readonly number[],
    text = "",
  ): Tween {
    if (!(duration > 0)) {
      throw new Error(`Tween duration must be greater than 0, got ${duration}`);
    }
    // Same key restarts the same object, so a re-triggered animation never doubles up.
    const tween = this.activeByKey.get(key) ?? this.takeFreeTween();
    tween.key = key;
    tween.kind = kind;
    tween.start = now;
    tween.duration = duration;
    tween.text = text;
    tween.active = true;
    this.copyData(tween, data);
    this.activeByKey.set(key, tween);
    return tween;
  }

  get(key: string): Tween | undefined {
    return this.activeByKey.get(key);
  }

  progress(tween: Tween, now: number): number {
    const raw = (now - tween.start) / tween.duration;
    if (raw <= 0) {
      return 0;
    }
    return raw >= 1 ? 1 : raw;
  }

  update(now: number): void {
    for (const tween of this.tweens) {
      if (tween.active && this.progress(tween, now) >= 1) {
        this.deactivate(tween);
      }
    }
  }

  forEachActive(kind: string, visit: (tween: Tween, progress: number) => void, now: number): void {
    for (const tween of this.tweens) {
      if (tween.active && tween.kind === kind) {
        visit(tween, this.progress(tween, now));
      }
    }
  }

  clear(): void {
    for (const tween of this.tweens) {
      tween.active = false;
    }
    this.activeByKey.clear();
  }

  // An inactive tween if any, otherwise the active one with the oldest start (recycled).
  private takeFreeTween(): Tween {
    let oldest: Tween | undefined;
    for (const tween of this.tweens) {
      if (!tween.active) {
        return tween;
      }
      if (oldest === undefined || tween.start < oldest.start) {
        oldest = tween;
      }
    }
    if (oldest === undefined) {
      throw new Error("TweenPool has no tweens");
    }
    this.activeByKey.delete(oldest.key);
    return oldest;
  }

  private deactivate(tween: Tween): void {
    tween.active = false;
    this.activeByKey.delete(tween.key);
  }

  private copyData(tween: Tween, data: readonly number[] | undefined): void {
    for (let slot = 0; slot < TWEEN_DATA_SLOTS; slot += 1) {
      tween.data[slot] = data?.[slot] ?? 0;
    }
  }
}
