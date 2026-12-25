import { z } from "zod";

export const CHANGE_TYPES = [
  "land_cleared",
  "excavation_or_foundation",
  "new_building",
  "roof_new_or_extended",
  "other",
] as const;
export const CONFIDENCE_LEVELS = ["low", "medium", "high"] as const;
export const FALSE_ALARM_REASONS = [
  "shadow",
  "season",
  "vehicle",
  "crop",
  "cloud",
  "misalignment",
] as const;

/** A point in image coordinates: 0 to 1, origin at the top left. */
export type Point = [x: number, y: number];

export type ChangeType = (typeof CHANGE_TYPES)[number];
export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

const unit = z.number().min(0).max(1);

export const detectedChangeSchema = z.object({
  type: z.enum(CHANGE_TYPES),
  polygon: z.array(z.tuple([unit, unit])).min(3),
  confidence: z.enum(CONFIDENCE_LEVELS),
  description: z.string(),
  possible_false_alarm: z.enum(FALSE_ALARM_REASONS).nullable(),
});
export type DetectedChange = z.infer<typeof detectedChangeSchema>;

export const detectionResultSchema = z.object({
  /** "not_comparable": the images show different places, or are too unclear to compare. */
  status: z.enum(["ok", "not_comparable"]),
  note: z.string().nullable(),
  beforeSummary: z.string().nullable(),
  afterSummary: z.string().nullable(),
  changes: z.array(detectedChangeSchema),
  model: z.string(),
  promptVersion: z.string(),
  rawResponse: z.string().nullable(),
});
export type DetectionResult = z.infer<typeof detectionResultSchema>;

/** Only pixels go in. There is deliberately no field for names, places or file names. */
export interface DetectionInput {
  before: Buffer;
  after: Buffer;
  mimeType: "image/jpeg";
}

export interface ChangeDetector {
  name: "mock" | "gemini" | "opencd-import";
  /** Which model and prompt will be used. Part of the cache key. */
  model: string;
  promptVersion: string;
  detect(input: DetectionInput): Promise<DetectionResult>;
}

/** What the browser receives. The raw AI response stays on the server. */
export type DetectResponse = Omit<DetectionResult, "rawResponse"> & {
  detector: "mock" | "gemini" | "identical-check";
  fromCache: boolean;
};
