"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { settings } from "@/config/settings";
import type { DetectResponse } from "@/lib/detectors/types";
import { AlignmentCheck } from "./AlignmentCheck";
import { ImagePicker, type ImageDetails, type PickedImage } from "./ImagePicker";
import { Results } from "./Results";
import { primaryButton, secondaryButton } from "./ui";

type Side = "before" | "after";
interface Failure {
  message: string;
  canRetry: boolean;
}

const noDetails: ImageDetails = { source: "", licence: "", captureDate: "" };
const maxMb = settings.images.maxTotalBytes / 1024 / 1024;

const noSubscription = () => () => {};

/** Waits until the page can react to input. A file chosen before that would be silently lost. */
export function CompareTool({ aiReady }: { aiReady: boolean }) {
  const started = useSyncExternalStore(noSubscription, () => true, () => false);
  if (!started) return <p className="mt-8" role="status">Loading…</p>;
  return <CompareForm aiReady={aiReady} />;
}

function CompareForm({ aiReady }: { aiReady: boolean }) {
  const [images, setImages] = useState<Record<Side, PickedImage | null>>({ before: null, after: null });
  const [details, setDetails] = useState<Record<Side, ImageDetails>>({ before: noDetails, after: noDetails });
  const [aligned, setAligned] = useState(false);
  const [detector, setDetector] = useState<"gemini" | "mock">(aiReady ? "gemini" : "mock");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DetectResponse | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  function clearResult() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setResult(null);
    setFailure(null);
  }

  function setImage(side: Side, image: PickedImage | null) {
    const old = images[side];
    if (old) URL.revokeObjectURL(old.url);
    setImages((all) => ({ ...all, [side]: image }));
    setAligned(false);
    clearResult();
  }

  const { before, after } = images;
  const tooLarge = Boolean(before && after && before.file.size + after.file.size > settings.images.maxTotalBytes);
  const ratioDiffers =
    before && after
      ? Math.abs((before.width / before.height) / (after.width / after.height) - 1) > settings.images.aspectRatioTolerance
      : false;
  const detailsDone = (["before", "after"] as const).every((s) => details[s].source.trim() && details[s].licence);
  const ready = Boolean(before && after && !tooLarge && detailsDone && aligned);

  async function run() {
    if (!before || !after) return;
    clearResult();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);

    const form = new FormData();
    form.set("detector", detector);
    form.set("aligned", "yes");
    for (const [side, image] of [["before", before], ["after", after]] as const) {
      form.set(side, image.file, side); // the real file name is not sent
      form.set(`${side}Source`, details[side].source);
      form.set(`${side}Licence`, details[side].licence);
      form.set(`${side}Date`, details[side].captureDate);
    }

    try {
      const response = await fetch("/api/detect", { method: "POST", body: form, signal: controller.signal });
      const body = await response.json();
      if (controller.signal.aborted) return;
      if (response.ok) setResult(body as DetectResponse);
      else setFailure(body.error as Failure);
    } catch {
      if (controller.signal.aborted) return;
      setFailure({ message: "Could not reach the server. Check that it is running, then try again.", canRetry: true });
    }
    setBusy(false);
  }

  return (
    <div className="mt-8">
      <section aria-labelledby="step-images">
        <h2 id="step-images" className="text-xl font-semibold">1. Add your images</h2>
        <p className="mt-1 text-muted">Both must show the same area. Together they must be under {maxMb} MB.</p>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <ImagePicker
            label="Before"
            image={before}
            details={details.before}
            onImage={(i) => setImage("before", i)}
            onDetails={(d) => setDetails((all) => ({ ...all, before: d }))}
          />
          <ImagePicker
            label="After"
            image={after}
            details={details.after}
            onImage={(i) => setImage("after", i)}
            onDetails={(d) => setDetails((all) => ({ ...all, after: d }))}
          />
        </div>
        {details.before.source && details.before.licence && !details.after.source && (
          <button
            type="button"
            className={`mt-4 ${secondaryButton}`}
            onClick={() =>
              setDetails((all) => ({
                ...all,
                after: { ...all.after, source: all.before.source, licence: all.before.licence },
              }))
            }
          >
            Use the same source and licence for the after image
          </button>
        )}
        {tooLarge && (
          <p role="alert" className="mt-4 font-medium text-red-800">
            Error: these images are over {maxMb} MB together. Save them as smaller JPG files and try again.
          </p>
        )}
      </section>

      {before && after && !tooLarge && (
        <>
          <section aria-labelledby="step-align" className="mt-10">
            <h2 id="step-align" className="text-xl font-semibold">2. Check that they line up</h2>
            <p className="mt-1 mb-4 text-muted">Move the slider. Roads and older buildings should stay in the same place.</p>
            {ratioDiffers && (
              <p role="alert" className="mb-4 rounded-md border-l-4 border-amber-700 bg-amber-50 p-4">
                <strong>Warning:</strong> the images have different shapes, so one is stretched here. They may not
                cover the same area.
              </p>
            )}
            <AlignmentCheck before={before} after={after} />
            <label className="mt-3 flex min-h-12 items-center gap-3 font-medium">
              <input
                type="checkbox"
                className="h-6 w-6 shrink-0 accent-brand"
                checked={aligned}
                onChange={(e) => setAligned(e.target.checked)}
              />
              Yes, both images show the same area and line up
            </label>
          </section>

          <section aria-labelledby="step-run" className="mt-10">
            <h2 id="step-run" className="text-xl font-semibold">3. Find changes</h2>
            <fieldset className="mt-3" disabled={busy}>
              <legend className="sr-only">How to look for changes</legend>
              <label className="flex min-h-11 items-start gap-3 py-2">
                <input
                  type="radio"
                  name="detector"
                  className="mt-1 h-5 w-5 shrink-0 accent-brand"
                  checked={detector === "gemini"}
                  disabled={!aiReady}
                  onChange={() => { setDetector("gemini"); clearResult(); }}
                />
                <span>
                  <span className="font-medium">Gemini AI</span>
                  <span className="block text-sm text-muted">
                    {aiReady
                      ? "Sends both images to Google. On the free plan, Google may use them and people may review them, so do not use private images."
                      : "Not set up yet. Add GEMINI_API_KEY and GEMINI_MODEL to .env.local, then restart the server."}
                  </span>
                </span>
              </label>
              <label className="flex min-h-11 items-start gap-3 py-2">
                <input
                  type="radio"
                  name="detector"
                  className="mt-1 h-5 w-5 shrink-0 accent-brand"
                  checked={detector === "mock"}
                  onChange={() => { setDetector("mock"); clearResult(); }}
                />
                <span>
                  <span className="font-medium">Demo data</span>
                  <span className="block text-sm text-muted">Shows made-up marks so you can try the page. Does not look at your images.</span>
                </span>
              </label>
            </fieldset>
            <button type="button" className={`mt-4 ${primaryButton}`} disabled={!ready || busy} onClick={run}>
              {busy ? "Looking for changes…" : "Find changes"}
            </button>
            {!ready && (
              <p className="mt-2 text-sm text-muted">
                {detailsDone ? "First confirm above that the images line up." : "First fill in where each image is from and its licence."}
              </p>
            )}
            {busy && <p role="status" className="mt-3">Comparing the images. This can take up to a minute or two.</p>}
            {failure && (
              <div role="alert" className="mt-6 rounded-lg border-2 border-red-700 bg-white p-4">
                <p><strong>Error:</strong> {failure.message}</p>
                {failure.canRetry && (
                  <button type="button" className={`mt-3 ${secondaryButton}`} onClick={run}>Try again</button>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {result && before && after && <Results result={result} before={before} after={after} />}
    </div>
  );
}
