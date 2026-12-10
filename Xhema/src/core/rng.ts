// Seeded pseudo-random numbers (mulberry32). Deterministic: the same seed and the same calls
// give the same results, which the simulation, replays and the level checker rely on.

const UINT32_RANGE = 4_294_967_296;

export interface Rng {
  /** A number in [0, 1). */
  next(): number;
  /** An integer in [min, max], both inclusive. */
  int(min: number, max: number): number;
  /** One element of a non-empty array. */
  pick<T>(items: readonly T[]): T;
  /** An index chosen with probability proportional to its weight. */
  weighted(weights: readonly number[]): number;
  getState(): number;
  setState(state: number): void;
}

/** Turns any number into a uint32 seed; NaN and infinities become 0, fractions are dropped. */
export function normaliseSeed(seed: number): number {
  if (!Number.isFinite(seed)) return 0;
  return Math.trunc(seed) >>> 0;
}

export function createRng(seed: number): Rng {
  let state = normaliseSeed(seed);

  function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE;
  }

  function int(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max)) {
      throw new Error(`int() needs integers, got ${min} and ${max}`);
    }
    if (min > max) throw new Error(`int() min ${min} is above max ${max}`);
    return min + Math.floor(next() * (max - min + 1));
  }

  function pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error("pick() on an empty array");
    return items[Math.floor(next() * items.length)] as T;
  }

  function weighted(weights: readonly number[]): number {
    let total = 0;
    for (const weight of weights) {
      if (!(weight >= 0)) throw new Error(`weighted() got a negative or invalid weight: ${weight}`);
      total += weight;
    }
    if (total <= 0) throw new Error("weighted() needs at least one positive weight");
    let remaining = next() * total;
    let lastPositive = -1;
    for (let index = 0; index < weights.length; index++) {
      const weight = weights[index] ?? 0;
      if (weight <= 0) continue;
      lastPositive = index;
      if (remaining < weight) return index;
      remaining -= weight;
    }
    // Floating-point rounding can leave a tiny remainder: fall back to the last positive weight.
    return lastPositive;
  }

  return {
    next,
    int,
    pick,
    weighted,
    getState: () => state,
    setState: (saved: number) => {
      state = normaliseSeed(saved);
    },
  };
}
