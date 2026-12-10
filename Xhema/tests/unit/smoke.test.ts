import { describe, expect, it } from "vitest";

describe("test runner", () => {
  it("runs", () => {
    expect(1 + 1).toBe(2);
  });

  it("uses UTC", () => {
    expect(new Date(0).getHours()).toBe(0);
  });
});
