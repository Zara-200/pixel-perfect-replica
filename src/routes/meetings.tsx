import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { NotebookText, Plus, Trash2 } from "lucide-react";
import type { FormEvent } from "react";

import { CopyButton } from "@/components/app/copy-button";
import { PageHeader } from "@/components/app/page-header";
import {
  EmptyState,
  ErrorNotice,
  GenerateButton,
  LoadingState,
} from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { todayLabel, useAi } from "@/hooks/use-ai";
import { useLocalStorage } from "@/hooks/use-local-storage";
import type { ActionItem, MeetingSummary } from "@/lib/ai-types";
import { summariseNotes } from "@/lib/ai.functions";

export const Route = createFileRoute("/meetings")({
  head: () => ({
    meta: [
      { title: "Meeting Notes Summarizer · AI Workplace Productivity Assistant" },
      { name: "description", content: "Turn long meeting notes into a clear summary, key points, decisions, action items, owners and deadlines." },
      { property: "og:title", content: "Meeting Notes Summarizer" },
      { property: "og:description", content: "Turn long meeting notes into a clear summary, key points, decisions, action items, owners and deadlines." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MeetingsPage,
});

type Summary = MeetingSummary;
type MeetingState = { notes: string; result: Summary | null };

function toText(r: Summary) {
  return [
    "SUMMARY",
    r.summary,
    "",
    "KEY POINTS",
    ...(r.keyPoints.length ? r.keyPoints.map((k) => `- ${k}`) : ["- None recorded"]),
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

function EditableList({
  title,
  itemLabel,
  empty,
  items,
  onChange,
}: {
  title: string;
  itemLabel: string;
  empty: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  return (
    <div className="panel space-y-3 p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {items.length === 0 && <p className="text-sm text-muted-foreground">{empty}</p>}
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            aria-label={`${itemLabel} ${i + 1}`}
            value={item}
            onChange={(e) => onChange(items.map((d, j) => (j === i ? e.target.value : d)))}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${itemLabel.toLowerCase()} ${i + 1}`}
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, ""])}>
        <Plus aria-hidden />
        Add {itemLabel.toLowerCase()}
      </Button>
    </div>
  );
}

function MeetingsPage() {
  const [state, setState] = useLocalStorage<MeetingState>("awpa.meetings", { notes: "", result: null });
  const { run, loading, error } = useAi(useServerFn(summariseNotes));
  // Summaries saved before key points existed have none.
  const result = state.result ? { ...state.result, keyPoints: state.result.keyPoints ?? [] } : null;
  const patch = (change: Partial<Summary>) =>
    setState((prev) => (prev.result ? { ...prev, result: { ...prev.result, ...change } } : prev));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const out = await run({ notes: state.notes, today: todayLabel() });
    if (out) setState((prev) => ({ ...prev, result: out }));
  };

  return (
    <>
      <PageHeader
        eyebrow="Meeting Notes Summarizer"
        title="From messy notes to a clear record"
        description="Paste your notes or transcript. You get a summary, the key points, the decisions made, and who owes what by when."
      />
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
          {error && <ErrorNotice message={error} />}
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

              <EditableList
                title="Key points"
                itemLabel="Key point"
                empty="No key points were found in these notes."
                items={result.keyPoints}
                onChange={(keyPoints) => patch({ keyPoints })}
              />
              <EditableList
                title="Key decisions"
                itemLabel="Decision"
                empty="No decisions were recorded in these notes."
                items={result.decisions}
                onChange={(decisions) => patch({ decisions })}
              />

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
