import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { detectionResultSchema, type DetectionResult } from "@/lib/detectors/types";

/**
 * Phase 1 storage: small JSON files in .data/ (ignored by git). Phase 3 replaces it with
 * the database. Images are not saved, only their hashes.
 */
const root = () => process.env.BUILDWATCH_DATA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".data");

export interface ImageRecord {
  pixelHash: string;
  source: string;
  licence: string;
  captureDate: string | null;
}

export interface RunRecord {
  detector: string;
  model: string | null;
  promptVersion: string | null;
  status: "completed" | "failed";
  fromCache: boolean;
  error: string | null;
  rawResponse: string | null;
  before: ImageRecord;
  after: ImageRecord;
}

export function cacheKey(parts: {
  detector: string;
  model: string;
  promptVersion: string;
  beforeHash: string;
  afterHash: string;
}): string {
  const { detector, model, promptVersion, beforeHash, afterHash } = parts;
  return createHash("sha256")
    .update(JSON.stringify([detector, model, promptVersion, beforeHash, afterHash]))
    .digest("hex");
}

async function writeJson(folder: string, name: string, value: unknown) {
  try {
    const dir = path.join(root(), folder);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${name}.json`), JSON.stringify(value, null, 2));
  } catch (error) {
    // Not being able to save must not hide a real result from the user.
    console.error(`Could not save to ${folder}:`, (error as NodeJS.ErrnoException).code);
  }
}

export async function readCache(key: string): Promise<DetectionResult | null> {
  try {
    const text = await readFile(path.join(root(), "cache", `${key}.json`), "utf8");
    return detectionResultSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

export const writeCache = (key: string, result: DetectionResult) => writeJson("cache", key, result);

export function saveRun(run: RunRecord) {
  const time = new Date().toISOString();
  return writeJson("runs", `${time.replaceAll(":", "-")}-${randomUUID().slice(0, 8)}`, { time, ...run });
}
