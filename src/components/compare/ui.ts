import type { ChangeType, Confidence, DetectedChange } from "@/lib/detectors/types";

export const TYPE_LABEL: Record<ChangeType, string> = {
  land_cleared: "Possible cleared land",
  excavation_or_foundation: "Possible excavation or foundation",
  new_building: "Possible new building",
  roof_new_or_extended: "Possible new or extended roof",
  other: "Other possible change",
};

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

export const FALSE_ALARM_LABEL: Record<NonNullable<DetectedChange["possible_false_alarm"]>, string> = {
  shadow: "a shadow",
  season: "a seasonal change",
  vehicle: "a vehicle",
  crop: "crops",
  cloud: "cloud",
  misalignment: "images not lining up",
};

const focus =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";
export const primaryButton = `min-h-12 rounded-md bg-brand px-6 font-medium text-white hover:bg-brand-dark ${focus}`;
export const secondaryButton = `min-h-12 rounded-md border border-brand bg-white px-5 font-medium text-brand hover:bg-paper ${focus}`;
