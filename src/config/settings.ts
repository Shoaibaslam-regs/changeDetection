/** All limits you may want to change live here. Safe to import in the browser: no secrets. */
export const settings = {
  images: {
    /** Both images together. Hosting plans such as Vercel Hobby cap a request at 4.5 MB. */
    maxTotalBytes: 4 * 1024 * 1024,
    acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
    /** Longest side, in pixels, of the copy sent to the AI. */
    aiMaxEdge: 1536,
    /** Refuse images above this many pixels (protects the server's memory). */
    maxPixels: 50_000_000,
    /** Refuse images with a side smaller than this. */
    minEdge: 64,
    /** Warn when the two width/height ratios differ by more than this share. */
    aspectRatioTolerance: 0.02,
  },
  ai: {
    timeoutMs: 45_000,
    maxChanges: 40,
  },
} as const;
