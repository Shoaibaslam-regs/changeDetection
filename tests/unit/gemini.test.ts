import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createGeminiDetector, parseGeminiAnswer, toAppError } from "@/lib/detectors/gemini";

const input = { before: Buffer.from("b"), after: Buffer.from("a"), mimeType: "image/jpeg" as const };
const answer = (extra: object = {}) =>
  JSON.stringify({
    before_summary: "A field.",
    after_summary: "A field with a building.",
    comparable: "yes",
    comparable_note: "",
    changes: [{
      type: "new_building", box_2d: [600, 600, 850, 850], confidence: "high",
      description: "A grey roof is visible.", possible_false_alarm: "none",
    }],
    ...extra,
  });

let server: Server | undefined;
afterEach(() => {
  server?.close();
  server = undefined;
  vi.unstubAllEnvs();
});

describe("reading Gemini answers", () => {
  it("accepts a valid answer", () => {
    const result = parseGeminiAnswer(answer(), "m");
    expect(result?.status).toBe("ok");
    expect(result?.changes[0].polygon[0]).toEqual([0.6, 0.6]);
    expect(result?.changes[0].possible_false_alarm).toBeNull();
  });
  it("shows no changes when the images are not comparable", () => {
    const result = parseGeminiAnswer(answer({ comparable: "different_place" }), "m");
    expect(result).toMatchObject({ status: "not_comparable", changes: [] });
    expect(result?.note).toBeTruthy();
  });
  it("rejects broken answers, including a box that cannot be drawn", () => {
    expect(parseGeminiAnswer("not json", "m")).toBeNull();
    expect(parseGeminiAnswer("{}", "m")).toBeNull();
    expect(parseGeminiAnswer(answer().replace("600,600,850,850", "600,600,600,850"), "m")).toBeNull();
  });
});

describe("Gemini detector", () => {
  it("retries once after an invalid answer", async () => {
    const ask = vi.fn().mockResolvedValueOnce("oops").mockResolvedValueOnce(answer());
    expect((await createGeminiDetector({ ask }).detect(input)).changes).toHaveLength(1);
    expect(ask).toHaveBeenCalledTimes(2);
  });
  it("gives an error, not a made-up result, after two invalid answers", async () => {
    const ask = vi.fn().mockResolvedValue("oops");
    await expect(createGeminiDetector({ ask }).detect(input)).rejects.toMatchObject({
      code: "INVALID_AI_ANSWER", rawResponse: "oops",
    });
    expect(ask).toHaveBeenCalledTimes(2);
  });
  it("says clearly when no key is set", () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect(() => createGeminiDetector()).toThrow(/not set up/);
  });
  it("does not pass raw error text on", () => {
    const error = toAppError(Object.assign(new Error("secret-key-123"), { status: 500 }));
    expect(error.message).not.toContain("secret");
  });
});

describe("the real Google SDK against a local stand-in server", () => {
  async function standIn(status: number, body: object) {
    const seen: { calls: number; url?: string; body?: Record<string, unknown> } = { calls: 0 };
    server = createServer((req, res) => {
      let text = "";
      req.on("data", (d) => (text += d));
      req.on("end", () => {
        seen.calls++;
        seen.url = req.url;
        seen.body = JSON.parse(text);
        res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
      });
    });
    await new Promise<void>((done) => server!.listen(0, "127.0.0.1", done));
    vi.stubEnv("GOOGLE_GEMINI_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("GEMINI_MODEL", "some-model");
    return seen;
  }

  it("sends two images, asks Google not to store them, and reads the answer", async () => {
    const seen = await standIn(200, {
      id: "1", status: "completed", model: "some-model",
      steps: [{ type: "model_output", content: [{ type: "text", text: answer() }] }],
    });
    const result = await createGeminiDetector().detect(input);
    expect(result.changes).toHaveLength(1);
    expect(seen.body).toMatchObject({ model: "some-model", store: false });
    const parts = seen.body!.input as { type: string }[];
    expect(parts.filter((p) => p.type === "image")).toHaveLength(2);
  });
  it("explains the free limit and does not hammer the service", async () => {
    const seen = await standIn(429, { error: { code: 429, message: "quota" } });
    await expect(createGeminiDetector().detect(input)).rejects.toMatchObject({ code: "RATE_LIMITED", canRetry: true });
    expect(seen.calls).toBe(1);
  });
});
