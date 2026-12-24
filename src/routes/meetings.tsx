import { createFileRoute } from "@tanstack/react-router";
import { NotebookText, Plus, Trash2 } from "lucide-react";
import type { FormEvent } from "react";

import { CopyButton } from "@/components/app/copy-button";
import { PageHeader } from "@/components/app/page-header";
import {
  ConnectNotice,
  EmptyState,
  ErrorNotice,
  GenerateButton,
  LoadingState,
} from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAi } from "@/hooks/use-ai";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { todayLabel } from "@/lib/ai";

export const Route = createFileRoute("/meetings")({
  head: () => ({
    meta: [
      { title: "Meeting Notes Summarizer · AI Workplace Productivity Assistant" },
      { name: "description", content: "Turn long meeting notes into a clear summary, key decisions, action items, owners and deadlines." },
      { property: "og:title", content: "Meeting Notes Summarizer" },
      { property: "og:description", content: "Turn long meeting notes into a clear summary, key decisions, action items, owners and deadlines." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MeetingsPage,
});

type ActionItem = { task: string; owner: string; deadline: string };
type Summary = { summary: string; decisions: string[]; actionItems: ActionItem[] };
type MeetingState = { notes: string; result: Summary | null };

const SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string", description: "3 to 5 sentence overview of the meeting" },
    decisions: { type: "array", items: { type: "string" }, description: "Decisions that were actually made" },
    actionItems: {
      type: "array",
      items: {
        type: "object",
        properties: {
          task: { type: "string" },
          owner: { type: "string", description: "Person responsible, or 'Unassigned'" },
          deadline: { type: "string", description: "Deadline as stated, or 'No deadline set'" },
        },
        required: ["task", "owner", "deadline"],
        additionalProperties: false,
      },
    },
  },
  required: ["summary", "decisions", "actionItems"],
  additionalProperties: false,
};

const SYSTEM = `You are a meticulous chief of staff who turns raw meeting notes into a reliable record.
Rules:
- Use only what is in the notes. Never invent decisions, owners or dates.
- Summary: 3 to 5 plain sentences covering purpose, main discussion and outcome.
- Decisions: only things that were agreed, one short sentence each. Empty list if none.
- Action items: one concrete task each, starting with a verb. Owner is the named person responsible, or "Unassigned". Deadline is the date or timeframe stated in the notes (resolve relative dates like "next Friday" against today's date), or "No deadline set".
- Plain text, no markdown.`;

function toText(r: Summary) {
  return [
    "SUMMARY",
    r.summary,
    "",
    "KEY DECISIONS",
    ...(r.decisions.length ? r.decisions.map((d) => `- ${d}`) : ["- None recorded"]),
    "",
    "ACTION ITEMS",
    ...(r.actionItems.length
      ? r.actionItems.map((a) => `- ${a.task} (Owner: ${a.owner}; Deadline: ${a.deadline})`)
      : ["- None recorded"]),
  ].join("\n");
}

function MeetingsPage() {
  const [state, setState] = useLocalStorage<MeetingState>("awpa.meetings", { notes: "", result: null });
  const { run, loading, error, connected, hydrated } = useAi();
  const result = state.result;
  const patch = (change: Partial<Summary>) =>
    setState((prev) => (prev.result ? { ...prev, result: { ...prev.result, ...change } } : prev));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const out = await run<Summary>({
      schemaName: "meeting_summary",
      schema: SCHEMA,
      system: SYSTEM,
      user: `Today's date: ${todayLabel()}\n\nMeeting notes:\n"""\n${state.notes}\n"""`,
    });
    if (out) setState((prev) => ({ ...prev, result: out }));
  };

  return (
    <>
      <PageHeader
        eyebrow="Meeting Notes Summarizer"
        title="From messy notes to a clear record"
        description="Paste your notes or transcript. You get a summary, the decisions made, and who owes what by when."
      />
      {hydrated && !connected && <ConnectNotice />}
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={onSubmit} className="panel h-fit space-y-5 p-6 sm:p-8">
          <div className="space-y-2">
            <Label htmlFor="notes">Meeting notes</Label>
            <Textarea
              id="notes"
              rows={18}
              required
              placeholder={"Weekly product sync, attendees: Maya, Tom, Aisha...\n\nMaya: beta feedback is mostly positive, checkout bug still open\nTom to fix checkout bug by Wednesday\nAgreed to move launch to the 21st..."}
              value={state.notes}
              onChange={(e) => setState((prev) => ({ ...prev, notes: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">{state.notes.trim() ? state.notes.trim().split(/\s+/).length : 0} words</p>
          </div>
          <GenerateButton loading={loading} disabled={state.notes.trim().length < 20}>
            {result ? "Summarise again" : "Summarise notes"}
          </GenerateButton>
        </form>

        <section className="space-y-4" aria-label="Meeting summary">
          {error && <ErrorNotice error={error} />}
          {loading ? (
            <div className="panel p-6">
              <LoadingState label="Reading your notes…" />
            </div>
          ) : result ? (
            <>
              <div className="panel space-y-2 p-6">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="summary" className="font-display text-lg font-semibold">
                    Summary
                  </Label>
                  <CopyButton label="Copy all" text={toText(result)} />
                </div>
                <Textarea id="summary" rows={6} value={result.summary} onChange={(e) => patch({ summary: e.target.value })} />
              </div>

              <div className="panel space-y-3 p-6">
                <h2 className="text-lg font-semibold">Key decisions</h2>
                {result.decisions.length === 0 && <p className="text-sm text-muted-foreground">No decisions were recorded in these notes.</p>}
                {result.decisions.map((decision, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      aria-label={`Decision ${i + 1}`}
                      value={decision}
                      onChange={(e) => patch({ decisions: result.decisions.map((d, j) => (j === i ? e.target.value : d)) })}
                    />
                    <Button type="button" variant="ghost" size="icon" aria-label={`Remove decision ${i + 1}`} onClick={() => patch({ decisions: result.decisions.filter((_, j) => j !== i) })}>
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => patch({ decisions: [...result.decisions, ""] })}>
                  <Plus aria-hidden />
                  Add decision
                </Button>
              </div>

              <div className="panel space-y-3 p-6">
                <h2 className="text-lg font-semibold">Action items</h2>
                {result.actionItems.length === 0 && <p className="text-sm text-muted-foreground">No action items were found in these notes.</p>}
                {result.actionItems.map((item, i) => {
                  const edit = (change: Partial<ActionItem>) =>
                    patch({ actionItems: result.actionItems.map((a, j) => (j === i ? { ...a, ...change } : a)) });
                  return (
                    <div key={i} className="space-y-2 rounded-2xl bg-background p-3">
                      <div className="flex items-center gap-2">
                        <Input aria-label={`Action ${i + 1}`} value={item.task} onChange={(e) => edit({ task: e.target.value })} />
                        <Button type="button" variant="ghost" size="icon" aria-label={`Remove action ${i + 1}`} onClick={() => patch({ actionItems: result.actionItems.filter((_, j) => j !== i) })}>
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label htmlFor={`owner-${i}`} className="text-xs text-muted-foreground">Responsible</Label>
                          <Input id={`owner-${i}`} value={item.owner} onChange={(e) => edit({ owner: e.target.value })} />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={`deadline-${i}`} className="text-xs text-muted-foreground">Deadline</Label>
                          <Input id={`deadline-${i}`} value={item.deadline} onChange={(e) => edit({ deadline: e.target.value })} />
                        </div>
                      </div>
                    </div>
                  );
                })}
                <Button type="button" variant="outline" size="sm" onClick={() => patch({ actionItems: [...result.actionItems, { task: "", owner: "Unassigned", deadline: "No deadline set" }] })}>
                  <Plus aria-hidden />
                  Add action item
                </Button>
              </div>
            </>
          ) : (
            <div className="panel p-6">
              <EmptyState icon={NotebookText} title="Your summary will appear here" description="Paste your meeting notes and summarise. Every section stays editable afterwards." />
            </div>
          )}
        </section>
      </div>
    </>
  );
}
