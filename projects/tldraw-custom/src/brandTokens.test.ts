import { describe, it, expect } from "vitest";
import { colors } from "./brandTokens";

describe("brandTokens", () => {
  it("exports color tokens", () => {
    expect(colors).toBeTruthy();
    expect(typeof colors.ink).toBe("string");
  });
});
