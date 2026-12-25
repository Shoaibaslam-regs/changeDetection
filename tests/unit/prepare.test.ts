import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { checkImage, prepareForAi } from "@/lib/images/prepare";
import { scene } from "../support/images";

describe("image checks", () => {
  it("rejects a file that only pretends to be an image", async () => {
    await expect(checkImage(Buffer.from("<html>not a jpg</html>"), "before")).rejects.toMatchObject({
      code: "UNSUPPORTED_TYPE",
    });
  });
  it("rejects a real image of a type we do not accept", async () => {
    await expect(checkImage(await scene(false).gif().toBuffer(), "before")).rejects.toMatchObject({
      code: "UNSUPPORTED_TYPE",
    });
  });
  it("rejects a damaged image", async () => {
    const png = await scene(false).png().toBuffer();
    await expect(checkImage(png.subarray(0, 200), "after")).rejects.toMatchObject({ code: "UNREADABLE_IMAGE" });
  });
  it("sees the same pixels as identical, even in another format or with metadata", async () => {
    const png = await checkImage(await scene(false).png().toBuffer(), "before");
    const webp = await checkImage(await scene(false).webp({ lossless: true }).toBuffer(), "after");
    const tagged = await checkImage(
      await scene(false).withExif({ IFD0: { Artist: "Someone" } }).png().toBuffer(), "after");
    const changed = await checkImage(await scene(true).png().toBuffer(), "after");
    expect(webp.pixelHash).toBe(png.pixelHash);
    expect(tagged.pixelHash).toBe(png.pixelHash);
    expect(changed.pixelHash).not.toBe(png.pixelHash);
  });
  it("removes EXIF, limits the size and gives both copies one shape", async () => {
    const big = await scene(false, 3000, 2250).withExif({ IFD0: { Artist: "Private Name" } }).jpeg().toBuffer();
    expect((await sharp(big).metadata()).exif).toBeDefined();
    const small = await scene(true).png().toBuffer();
    const out = await prepareForAi(await checkImage(small, "before"), await checkImage(big, "after"));
    for (const copy of [out.before, out.after]) {
      const meta = await sharp(copy).metadata();
      expect(meta).toMatchObject({ format: "jpeg", width: 1536, height: 1152 });
      expect(meta.exif).toBeUndefined();
      expect(copy.includes("Private Name")).toBe(false);
    }
  });
});
