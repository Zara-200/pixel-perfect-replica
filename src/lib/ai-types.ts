// Shapes shared by the screens and the server functions that call the built-in AI.

export const TONES = ["Professional", "Formal", "Friendly", "Persuasive"] as const;
export type Tone = (typeof TONES)[number];

export type EmailDraft = { subject: string; body: string };

export type ActionItem = { task: string; owner: string; deadline: string };
export type MeetingSummary = {
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: ActionItem[];
};

export type Priority = "High" | "Medium" | "Low";
export type PlanBlock = { time: string; title: string; priority: Priority; deadline: string; note: string };
export type PlanDraft = { overview: string; days: { label: string; blocks: PlanBlock[] }[] };

/** Every AI call resolves to real model output or a plain-language reason it failed. */
export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };
