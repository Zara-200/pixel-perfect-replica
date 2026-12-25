import { describe, expect, it, vi } from "vitest";

const events = vi.hoisted(() => ({ list: [] as unknown[] }));

vi.mock("@lovable.dev/ai-gateway", () => ({
  GatewayError: class GatewayError extends Error {},
  streamResponse: async () => ({
    async *[Symbol.asyncIterator]() {
      yield* events.list;
    },
  }),
}));

import { summariseMeeting } from "@/lib/ai.server";

const input = { notes: "Tom to fix the checkout bug by Wednesday.", today: "Friday 25 December 2026" };

describe("AI results are real model output or an error, never filler", () => {
  it("returns what the model wrote once the response completes", async () => {
    const data = { summary: "s", keyPoints: ["k"], decisions: [], actionItems: [] };
    events.list = [
      { type: "response.output_text.delta", delta: JSON.stringify(data) },
      { type: "response.completed" },
    ];

    await expect(summariseMeeting(input)).resolves.toEqual({ ok: true, data });
  });

  it("fails instead of returning partial text when the response never completes", async () => {
    events.list = [{ type: "response.output_text.delta", delta: '{"summary":"half' }];

    const result = await summariseMeeting(input);

    expect(result.ok).toBe(false);
  });
});
