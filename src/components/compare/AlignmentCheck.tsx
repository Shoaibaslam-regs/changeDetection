"use client";

import { useState } from "react";
import type { PickedImage } from "./ImagePicker";

/** Shows "after" on top of "before", with adjustable opacity. */
export function AlignmentCheck({ before, after }: { before: PickedImage; after: PickedImage }) {
  const [opacity, setOpacity] = useState(50);
  return (
    <div>
      <div
        className="relative mx-auto overflow-hidden rounded-md bg-black"
        style={{ aspectRatio: `${after.width} / ${after.height}`, maxWidth: `calc(70vh * ${after.width / after.height})` }}
      >
        {/* eslint-disable @next/next/no-img-element -- local object URLs */}
        <img src={before.url} alt="Before image" className="absolute inset-0 h-full w-full object-fill" />
        <img
          src={after.url}
          alt="After image, laid over the before image"
          className="absolute inset-0 h-full w-full object-fill"
          style={{ opacity: opacity / 100 }}
        />
        {/* eslint-enable @next/next/no-img-element */}
      </div>
      <label className="mt-4 flex items-center gap-3 font-medium">
        <span>Before</span>
        <input
          type="range"
          min={0}
          max={100}
          value={opacity}
          aria-label="Opacity of the after image"
          onChange={(e) => setOpacity(Number(e.target.value))}
          className="h-11 flex-1 accent-brand"
        />
        <span>After</span>
      </label>
    </div>
  );
}
