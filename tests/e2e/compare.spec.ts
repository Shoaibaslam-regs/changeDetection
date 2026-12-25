import { expect, test, type Page } from "@playwright/test";
import { scene } from "../support/images";

const png = async (changed: boolean, w?: number, h?: number) => ({
  name: "picture.png",
  mimeType: "image/png",
  buffer: await scene(changed, w, h).png().toBuffer(),
});

async function fill(page: Page, before: Awaited<ReturnType<typeof png>>, after: typeof before) {
  await page.goto("/");
  await page.getByLabel("Before image").setInputFiles(before);
  await page.getByLabel("After image", { exact: true }).setInputFiles(after);
  await page.getByLabel("Where is it from?").first().fill("Test drawing");
  await page.getByLabel("Licence").first().selectOption("My own image");
  await page.getByRole("button", { name: /Use the same source/ }).click();
  await page.getByLabel(/both images show the same area/).check();
}

test("demo detector marks changes and labels them as demo data", async ({ page }, info) => {
  await fill(page, await png(false), await png(true));
  await page.getByLabel("Demo data").check();
  await page.getByRole("button", { name: "Find changes" }).click();
  await expect(page.getByRole("heading", { name: "3 possible changes found" })).toBeVisible();
  await expect(page.getByText("DEMO DATA.")).toBeVisible();
  await expect(page.getByTestId("change-mark")).toHaveCount(3);

  await page.getByRole("button", { name: "Change 2: Possible cleared land" }).click();
  await expect(page.getByRole("listitem").nth(1).getByRole("button")).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Move between the before and after image").fill("80");
  await page.screenshot({ path: `test-results/results-${info.project.name}.png`, fullPage: true });

  await page.getByLabel("Show marked changes").uncheck();
  await expect(page.getByTestId("change-mark")).toHaveCount(0);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("identical images give no change found without the AI", async ({ page }) => {
  await fill(page, await png(false), await png(false));
  await page.getByRole("button", { name: "Find changes" }).click();
  await expect(page.getByRole("heading", { name: "No change found" })).toBeVisible();
  await expect(page.getByText("the AI was not used")).toBeVisible();
});

test("Gemini cannot be chosen without a key", async ({ page }) => {
  await fill(page, await png(false), await png(true));
  await expect(page.getByLabel("Gemini AI")).toBeDisabled();
  await expect(page.getByText(/Not set up yet/)).toBeVisible();
});

test("warns when the image shapes differ", async ({ page }) => {
  await fill(page, await png(false), await png(true, 800, 800));
  await expect(page.getByText(/different shapes/)).toBeVisible();
});

test("the server refuses bad uploads and reports a missing key", async ({ request }) => {
  const good = await png(false);
  const send = (after: typeof good, detector = "mock") =>
    request.post("/api/detect", {
      multipart: {
        detector, aligned: "yes", before: good, after,
        beforeSource: "Test", beforeLicence: "Own", beforeDate: "",
        afterSource: "Test", afterLicence: "Own", afterDate: "2026-01-31",
      },
    });
  const fake = await send({ ...good, buffer: Buffer.from("not an image") });
  expect(fake.status()).toBe(415);
  const large = await send({ ...good, buffer: Buffer.alloc(5 * 1024 * 1024) });
  expect(large.status()).toBe(413);
  const noKey = await send(await png(true), "gemini");
  expect(noKey.status()).toBe(503);
  expect((await noKey.json()).error.code).toBe("NO_API_KEY");
});
