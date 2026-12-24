import { afterEach, describe, expect, it, vi } from "vitest";

import { AiError, generateStructured } from "@/lib/ai";

const base = { system: "s", user: "u", schemaName: "x", schema: {} };

describe("AI generation needs a real connection", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("fails without an API key and never calls the AI", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const attempt = generateStructured({ ...base, settings: { apiKey: "  ", model: "any" } });

    await expect(attempt).rejects.toMatchObject({ kind: "missing_key" });
    await expect(attempt).rejects.toBeInstanceOf(AiError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports a rejected key instead of returning text", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ error: { message: "bad" } }), { status: 401 })),
    );

    await expect(
      generateStructured({ ...base, settings: { apiKey: "sk-wrong", model: "any" } }),
    ).rejects.toMatchObject({ kind: "invalid_key" });
  });
});
