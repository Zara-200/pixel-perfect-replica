// Talks to OpenAI straight from the browser with the key the person saved in Settings.
// There is no fallback text: without a working connection every call fails with an AiError.

export type AiSettings = { apiKey: string; model: string };

export const SETTINGS_KEY = "awpa.settings";
export const EMPTY_SETTINGS: AiSettings = { apiKey: "", model: "" };

export type AiErrorKind =
  | "missing_key"
  | "missing_model"
  | "invalid_key"
  | "rate_limited"
  | "network"
  | "refused"
  | "incomplete"
  | "bad_response"
  | "provider";

export class AiError extends Error {
  kind: AiErrorKind;
  constructor(kind: AiErrorKind, message: string) {
    super(message);
    this.name = "AiError";
    this.kind = kind;
  }
}

const BASE = "https://api.openai.com/v1";

export function isConnected(settings: AiSettings) {
  return settings.apiKey.trim() !== "" && settings.model.trim() !== "";
}

async function request(apiKey: string, path: string, init?: RequestInit): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    });
  } catch {
    throw new AiError("network", "Couldn't reach OpenAI. Check your internet connection and try again.");
  }
  if (res.ok) return res.json();

  let detail = "";
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    detail = body.error?.message ?? "";
  } catch {
    // No readable error body.
  }
  if (res.status === 401) {
    throw new AiError("invalid_key", "OpenAI rejected this API key. Check it in Settings.");
  }
  if (res.status === 429) {
    throw new AiError(
      "rate_limited",
      detail || "OpenAI is limiting requests for this key, or it has run out of credit. Try again shortly.",
    );
  }
  throw new AiError("provider", detail || `OpenAI returned an error (${res.status}).`);
}

const NOT_TEXT = /(image|audio|transcribe|tts|realtime|live|embedding|search|moderation|codex|instruct)/;

/** Text models this key can use, newest-looking first. Also proves the key works. */
export async function listTextModels(apiKey: string): Promise<string[]> {
  const key = apiKey.trim();
  if (!key) throw new AiError("missing_key", "Add your OpenAI API key first.");
  const body = (await request(key, "/models")) as { data?: { id?: string }[] };
  const ids = (body.data ?? [])
    .map((m) => m.id ?? "")
    .filter((id) => /^(gpt-|o\d)/.test(id) && !NOT_TEXT.test(id));
  return ids.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
}

export type StructuredRequest = {
  settings: AiSettings;
  system: string;
  user: string;
  schemaName: string;
  schema: Record<string, unknown>;
};

type ResponsesBody = {
  status?: string;
  incomplete_details?: { reason?: string } | null;
  output?: {
    type?: string;
    content?: { type?: string; text?: string; refusal?: string }[];
  }[];
};

export async function generateStructured<T>(req: StructuredRequest): Promise<T> {
  const apiKey = req.settings.apiKey.trim();
  const model = req.settings.model.trim();
  if (!apiKey) {
    throw new AiError("missing_key", "No AI connection yet. Add your OpenAI API key in Settings to generate.");
  }
  if (!model) {
    throw new AiError("missing_model", "Choose an AI model in Settings to generate.");
  }

  const body = (await request(apiKey, "/responses", {
    method: "POST",
    body: JSON.stringify({
      model,
      input: [
        { role: "system", content: req.system },
        { role: "user", content: req.user },
      ],
      text: {
        format: { type: "json_schema", name: req.schemaName, schema: req.schema, strict: true },
      },
    }),
  })) as ResponsesBody;

  if (body.status !== "completed") {
    const reason = body.incomplete_details?.reason;
    throw new AiError(
      "incomplete",
      reason === "content_filter"
        ? "The AI declined this request because of its content rules."
        : "The AI stopped before finishing. Try again, or shorten your input.",
    );
  }

  let text = "";
  for (const item of body.output ?? []) {
    if (item.type !== "message") continue;
    for (const part of item.content ?? []) {
      if (part.type === "refusal") {
        throw new AiError("refused", part.refusal || "The AI declined this request.");
      }
      if (part.type === "output_text" && part.text) text += part.text;
    }
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AiError("bad_response", "The AI sent back something unreadable. Please try again.");
  }
}

export function todayLabel() {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
