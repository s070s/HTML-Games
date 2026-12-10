// vitest.config.ts sets TZ=UTC; fail fast if a run ever ignores it (date-based rules: streaks, seasons, events).
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
if (zone !== "UTC" && zone !== "Etc/UTC") {
  throw new Error(`Tests must run in UTC, got ${zone}`);
}
