"use client";

import { useState } from "react";
import { settings } from "@/config/settings";

export interface PickedImage {
  file: File;
  url: string;
  width: number;
  height: number;
}
export interface ImageDetails {
  source: string;
  licence: string;
  captureDate: string;
}

const LICENCES = [
  "My own image",
  "Open licence",
  "Used with the owner's permission",
  "Not sure (private testing only)",
];

const field = "mt-1 block min-h-11 w-full rounded-md border border-line bg-white px-3";

export function ImagePicker(props: {
  label: "Before" | "After";
  image: PickedImage | null;
  details: ImageDetails;
  onImage: (image: PickedImage | null) => void;
  onDetails: (details: ImageDetails) => void;
}) {
  const { label, image, details, onImage, onDetails } = props;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!(settings.images.acceptedTypes as readonly string[]).includes(file.type)) {
      onImage(null);
      setError("Please choose a JPG, PNG or WebP image.");
      return;
    }
    setLoading(true);
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      onImage({ file, url, width: img.naturalWidth, height: img.naturalHeight });
    } catch {
      URL.revokeObjectURL(url);
      onImage(null);
      setError("This image could not be opened. It may be damaged.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <fieldset className="min-w-0 rounded-lg border border-line bg-white p-4">
      <legend className="px-1 text-lg font-semibold">{label}</legend>
      <label
        className="relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-md border-2 border-dashed border-line bg-paper text-center focus-within:border-brand hover:border-brand"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void choose(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          className="sr-only"
          aria-label={`${label} image`}
          accept={settings.images.acceptedTypes.join(",")}
          onChange={(e) => {
            void choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview, never uploaded for this
          <img src={image.url} alt={`${label} image preview`} className="h-full w-full object-contain" />
        ) : (
          <span className="px-4">
            <span className="font-medium text-brand">{loading ? "Opening…" : `Choose the ${label.toLowerCase()} image`}</span>
            <span className="mt-1 block text-sm text-muted">or drop it here. JPG, PNG or WebP.</span>
          </span>
        )}
      </label>
      {image && (
        <p className="mt-2 text-sm break-all text-muted">
          {image.file.name} ({image.width} × {image.height}, {(image.file.size / 1024 / 1024).toFixed(2)} MB).
          Select the image to replace it.
        </p>
      )}
      {error && <p role="alert" className="mt-2 font-medium text-red-800">Error: {error}</p>}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium sm:col-span-2">
          Where is it from?
          <input
            className={field}
            maxLength={200}
            placeholder="For example: my drone"
            value={details.source}
            onChange={(e) => onDetails({ ...details, source: e.target.value })}
          />
        </label>
        <label className="text-sm font-medium">
          Licence
          <select
            className={field}
            value={details.licence}
            onChange={(e) => onDetails({ ...details, licence: e.target.value })}
          >
            <option value="">Choose one</option>
            {LICENCES.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Date taken (if known)
          <input
            type="date"
            className={field}
            value={details.captureDate}
            onChange={(e) => onDetails({ ...details, captureDate: e.target.value })}
          />
        </label>
      </div>
    </fieldset>
  );
}
