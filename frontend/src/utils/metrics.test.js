import { describe, expect, it } from "vitest";
import { formatDuration, formatFrequency, formatRate } from "./metrics";

describe("metrics helpers", () => {
  it("formats durations", () => {
    expect(formatDuration(45000)).toBe("45s");
    expect(formatDuration(125000)).toBe("2m 5s");
  });

  it("formats percentages", () => {
    expect(formatRate(87.456)).toBe("87.5%");
  });

  it("formats deployment frequencies", () => {
    expect(formatFrequency(1.237)).toBe("1.24/day");
  });
});

