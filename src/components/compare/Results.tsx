"use client";

import { useState } from "react";
import type { DetectResponse } from "@/lib/detectors/types";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import type { PickedImage } from "./ImagePicker";
import { CONFIDENCE_LABEL, FALSE_ALARM_LABEL, TYPE_LABEL } from "./ui";

function heading(result: DetectResponse) {
  if (result.status === "not_comparable") return "These images could not be compared";
  const n = result.changes.length;
  if (n === 0) return "No change found";
  return `${n} possible ${n === 1 ? "change" : "changes"} found`;
}

export function Results({ result, before, after }: { result: DetectResponse; before: PickedImage; after: PickedImage }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [showMarks, setShowMarks] = useState(true);
  const { changes } = result;

  return (
    <section aria-labelledby="results-heading" className="mt-8">
      {result.detector === "mock" && (
        <p className="mb-4 rounded-md border-2 border-dashed border-amber-700 bg-amber-50 p-4">
          <strong>DEMO DATA.</strong> These marks are made up and always the same. Nobody and nothing has looked at
          your images.
        </p>
      )}
      <div role="status">
        <h2 id="results-heading" className="text-2xl font-semibold">{heading(result)}</h2>
      </div>
      {result.detector === "identical-check" && (
        <p className="mt-2">The two images are identical, so the AI was not used.</p>
      )}
      {result.note && <p className="mt-2">{result.note}</p>}
      {result.detector === "gemini" && (
        <p className="mt-2 max-w-3xl text-muted">
          These are suspicions from an AI, not proof. The boxes are approximate, and changes can be missed.
        </p>
      )}

      {(result.beforeSummary || result.afterSummary) && (
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="font-semibold">What the AI sees before</dt>
            <dd>{result.beforeSummary}</dd>
          </div>
          <div>
            <dt className="font-semibold">What the AI sees after</dt>
            <dd>{result.afterSummary}</dd>
          </div>
        </dl>
      )}

      <div className={`mt-6 grid gap-6 ${changes.length ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}>
        <div className="min-w-0">
          <BeforeAfterSlider
            before={before}
            after={after}
            changes={changes}
            showMarks={showMarks}
            selected={selected}
            onSelect={setSelected}
          />
          {changes.length > 0 && (
            <label className="mt-3 inline-flex min-h-11 items-center gap-3 font-medium">
              <input
                type="checkbox"
                className="h-5 w-5 accent-brand"
                checked={showMarks}
                onChange={(e) => setShowMarks(e.target.checked)}
              />
              Show marked changes
            </label>
          )}
        </div>

        {changes.length > 0 && (
          <ol className="divide-y divide-line self-start rounded-lg border border-line bg-white">
            {changes.map((c, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={selected === i}
                  onClick={() => {
                    setSelected(i);
                    setShowMarks(true);
                  }}
                  className={`flex w-full gap-3 p-4 text-left focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand ${selected === i ? "bg-pink-50" : "hover:bg-paper"}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mark text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{TYPE_LABEL[c.type]}</span>
                    <span className="block text-sm text-muted">{CONFIDENCE_LABEL[c.confidence]}</span>
                    <span className="mt-1 block">{c.description}</span>
                    {c.possible_false_alarm && (
                      <span className="mt-1 block text-sm">
                        May be a false alarm: {FALSE_ALARM_LABEL[c.possible_false_alarm]}.
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      {result.detector === "gemini" && (
        <p className="mt-4 text-sm text-muted">
          Model: {result.model}. {result.fromCache && "Saved result from an earlier run on the same images."}
        </p>
      )}
    </section>
  );
}
