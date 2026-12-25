import type { ChangeDetector } from "./types";

/** Fixed, made-up results for trying the page without an AI key. The page labels them DEMO DATA. */
export const mockDetector: ChangeDetector = {
  name: "mock",
  model: "demo-data",
  promptVersion: "demo-v1",
  async detect() {
    return {
      status: "ok",
      note: null,
      beforeSummary: null,
      afterSummary: null,
      changes: [
        {
          type: "new_building",
          polygon: [[0.14, 0.18], [0.36, 0.16], [0.38, 0.42], [0.15, 0.44]],
          confidence: "high",
          description: "Made-up example of a possible new building.",
          possible_false_alarm: null,
        },
        {
          type: "land_cleared",
          polygon: [[0.55, 0.5], [0.86, 0.5], [0.86, 0.82], [0.55, 0.82]],
          confidence: "medium",
          description: "Made-up example of possibly cleared land.",
          possible_false_alarm: "season",
        },
        {
          type: "roof_new_or_extended",
          polygon: [[0.62, 0.14], [0.78, 0.14], [0.78, 0.29], [0.62, 0.29]],
          confidence: "low",
          description: "Made-up example of a possible roof extension.",
          possible_false_alarm: "shadow",
        },
      ],
      model: this.model,
      promptVersion: this.promptVersion,
      rawResponse: null,
    };
  },
};
