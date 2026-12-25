import { z } from "zod";
import { settings } from "@/config/settings";
import { createGeminiDetector } from "@/lib/detectors/gemini";
import { mockDetector } from "@/lib/detectors/mock";
import type { ChangeDetector, DetectionResult, DetectResponse } from "@/lib/detectors/types";
import { AppError } from "@/lib/errors";
import { checkImage, prepareForAi } from "@/lib/images/prepare";
import { cacheKey, readCache, saveRun, writeCache } from "@/lib/runs/store";

export const maxDuration = 120;

const imageInfo = z.object({
  source: z.string().trim().min(1).max(200),
  licence: z.string().trim().min(1).max(200),
  captureDate: z.union([z.iso.date(), z.literal("")]).transform((v) => v || null),
});

const formSchema = z.object({
  detector: z.enum(["gemini", "mock"]),
  aligned: z.literal("yes"),
  before: z.file().min(1),
  after: z.file().min(1),
  beforeInfo: imageInfo,
  afterInfo: imageInfo,
});

const TOO_LARGE = () =>
  new AppError(
    "TOO_LARGE",
    `The two images together must be under ${settings.images.maxTotalBytes / 1024 / 1024} MB.`,
    413,
  );

async function readForm(request: Request) {
  // A little extra room for the form's own text.
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > settings.images.maxTotalBytes + 64 * 1024) throw TOO_LARGE();

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new AppError("BAD_REQUEST", "The upload could not be read. Please try again.", 400, true);
  }
  const info = (prefix: string) => ({
    source: form.get(`${prefix}Source`),
    licence: form.get(`${prefix}Licence`),
    captureDate: form.get(`${prefix}Date`) ?? "",
  });
  const parsed = formSchema.safeParse({
    detector: form.get("detector"),
    aligned: form.get("aligned"),
    before: form.get("before"),
    after: form.get("after"),
    beforeInfo: info("before"),
    afterInfo: info("after"),
  });
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      "Something is missing. Add both images with their source and licence, and confirm that they line up.",
      400,
    );
  }
  if (parsed.data.before.size + parsed.data.after.size > settings.images.maxTotalBytes) throw TOO_LARGE();
  return parsed.data;
}

const toBuffer = async (file: File) => Buffer.from(await file.arrayBuffer());

const reply = (
  result: DetectionResult,
  detector: DetectResponse["detector"],
  fromCache: boolean,
) => {
  const { rawResponse: _hidden, ...visible } = result;
  void _hidden;
  return Response.json({ ...visible, detector, fromCache } satisfies DetectResponse);
};

async function handle(request: Request): Promise<Response> {
  const form = await readForm(request);
  const [before, after] = await Promise.all([
    checkImage(await toBuffer(form.before), "before"),
    checkImage(await toBuffer(form.after), "after"),
  ]);
  const images = {
    before: { pixelHash: before.pixelHash, ...form.beforeInfo },
    after: { pixelHash: after.pixelHash, ...form.afterInfo },
  };

  // Identical images: answer here, without using any detector.
  if (before.pixelHash === after.pixelHash) {
    await saveRun({
      detector: "identical-check", model: null, promptVersion: null, status: "completed",
      fromCache: false, error: null, rawResponse: null, ...images,
    });
    return reply(
      {
        status: "ok", note: null, beforeSummary: null, afterSummary: null, changes: [],
        model: "none", promptVersion: "none", rawResponse: null,
      },
      "identical-check",
      false,
    );
  }

  let detector: ChangeDetector | null = null;
  try {
    detector = form.detector === "mock" ? mockDetector : createGeminiDetector();
    const key = cacheKey({
      detector: detector.name, model: detector.model, promptVersion: detector.promptVersion,
      beforeHash: before.pixelHash, afterHash: after.pixelHash,
    });
    const cached = await readCache(key);
    const result = cached ?? (await detector.detect(await prepareForAi(before, after)));
    if (!cached) await writeCache(key, result);
    await saveRun({
      detector: detector.name, model: result.model, promptVersion: result.promptVersion,
      status: "completed", fromCache: Boolean(cached), error: null,
      rawResponse: result.rawResponse, ...images,
    });
    return reply(result, form.detector, Boolean(cached));
  } catch (error) {
    await saveRun({
      detector: form.detector, model: detector?.model ?? null,
      promptVersion: detector?.promptVersion ?? null, status: "failed", fromCache: false,
      error: error instanceof AppError ? error.code : "UNEXPECTED",
      rawResponse: error instanceof AppError ? error.rawResponse : null, ...images,
    });
    throw error;
  }
}

export async function POST(request: Request) {
  try {
    return await handle(request);
  } catch (error) {
    if (error instanceof AppError) {
      const { code, message, canRetry, httpStatus } = error;
      return Response.json({ error: { code, message, canRetry } }, { status: httpStatus });
    }
    console.error("Unexpected error in /api/detect:", error instanceof Error ? error.name : "unknown");
    return Response.json(
      { error: { code: "UNEXPECTED", message: "Something went wrong. No result was produced.", canRetry: true } },
      { status: 500 },
    );
  }
}
