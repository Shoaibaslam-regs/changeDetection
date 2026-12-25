import { describe, expect, it } from "vitest";
import { geminiBoxToPolygon } from "@/lib/geometry/box";

describe("geminiBoxToPolygon", () => {
  it("swaps Gemini's y-first order to x-first and scales to 0-1", () => {
    expect(geminiBoxToPolygon([100, 200, 300, 600])).toEqual([
      [0.2, 0.1], [0.6, 0.1], [0.6, 0.3], [0.2, 0.3],
    ]);
  });
  it("keeps points inside the image", () => {
    expect(geminiBoxToPolygon([-50, 900, 500, 1200])).toEqual([
      [0.9, 0], [1, 0], [1, 0.5], [0.9, 0.5],
    ]);
  });
  it("fixes reversed corners", () => {
    expect(geminiBoxToPolygon([300, 600, 100, 200])).toEqual(geminiBoxToPolygon([100, 200, 300, 600]));
  });
  it("rejects boxes that cannot be drawn", () => {
    expect(geminiBoxToPolygon([1, 2, 3])).toBeNull();
    expect(geminiBoxToPolygon([10, 10, 10, 50])).toBeNull();
    expect(geminiBoxToPolygon([NaN, 0, 10, 10])).toBeNull();
  });
});
