"use client";

import { useState } from "react";
import type { DetectedChange, Point } from "@/lib/detectors/types";
import type { PickedImage } from "./ImagePicker";
import { TYPE_LABEL } from "./ui";

/** Number badges sit at the polygon's top-left-most point, kept inside the picture. */
function badgePosition(polygon: Point[]) {
  const [x, y] = polygon.reduce((best, p) => (p[0] + p[1] < best[0] + best[1] ? p : best));
  const keepInside = (v: number) => `${Math.min(0.96, Math.max(0.04, v)) * 100}%`;
  return { left: keepInside(x), top: keepInside(y) };
}

export function BeforeAfterSlider(props: {
  before: PickedImage;
  after: PickedImage;
  changes: DetectedChange[];
  showMarks: boolean;
  selected: number | null;
  onSelect: (index: number) => void;
}) {
  const { before, after, changes, showMarks, selected, onSelect } = props;
  const [split, setSplit] = useState(50);

  return (
    <div
      className="relative mx-auto touch-pan-y overflow-hidden rounded-md bg-black select-none"
      style={{ aspectRatio: `${after.width} / ${after.height}`, maxWidth: `calc(75vh * ${after.width / after.height})` }}
    >
      {/* eslint-disable @next/next/no-img-element -- local object URLs */}
      <img src={after.url} alt="After image" className="absolute inset-0 h-full w-full object-fill" />
      <img
        src={before.url}
        alt="Before image"
        className="absolute inset-0 h-full w-full object-fill"
        style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
      />
      {/* eslint-enable @next/next/no-img-element */}

      {showMarks && (
        <svg
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {changes.map((c, i) => {
            const points = c.polygon.map((p) => p.join(",")).join(" ");
            const active = selected === i;
            return (
              <g key={i} data-testid="change-mark">
                <polygon points={points} fill="none" stroke="#fff" strokeWidth={active ? 8 : 5} vectorEffect="non-scaling-stroke" />
                <polygon
                  points={points}
                  className="fill-mark stroke-mark"
                  fillOpacity={active ? 0.35 : 0.12}
                  strokeWidth={active ? 5 : 2.5}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            );
          })}
        </svg>
      )}

      <input
        type="range"
        min={0}
        max={100}
        value={split}
        aria-label="Move between the before and after image"
        onChange={(e) => setSplit(Number(e.target.value))}
        className="peer absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
      />
      <div
        className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_4px_#000] peer-focus-visible:bg-yellow-300"
        style={{ left: `${split}%` }}
        aria-hidden="true"
      >
        <span className="absolute bottom-6 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full bg-white text-lg text-ink shadow">
          ↔
        </span>
      </div>
      <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/75 px-2 py-1 text-sm text-white">Before</span>
      <span className="pointer-events-none absolute right-2 bottom-2 rounded bg-black/75 px-2 py-1 text-sm text-white">After</span>

      {showMarks &&
        changes.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSelect(i)}
            aria-pressed={selected === i}
            aria-label={`Change ${i + 1}: ${TYPE_LABEL[c.type]}`}
            style={badgePosition(c.polygon)}
            className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-mark font-semibold text-white shadow focus-visible:outline-3 focus-visible:outline-yellow-300"
          >
            {i + 1}
          </button>
        ))}
    </div>
  );
}
