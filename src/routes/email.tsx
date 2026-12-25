import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Mail, RefreshCw } from "lucide-react";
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
import { useAi } from "@/hooks/use-ai";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { TONES, type EmailDraft, type Tone } from "@/lib/ai-types";
import { generateEmail } from "@/lib/ai.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/email")({
  head: () => ({
    meta: [
      { title: "Smart Email Generator · AI Workplace Productivity Assistant" },
      { name: "description", content: "Generate personalised emails in a professional, formal, friendly or persuasive tone." },
      { property: "og:title", content: "Smart Email Generator" },
      { property: "og:description", content: "Generate personalised emails in a professional, formal, friendly or persuasive tone." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EmailPage,
});

type EmailState = {
  recipient: string;
  subject: string;
  purpose: string;
  details: string;
  tone: Tone;
  result: EmailDraft | null;
};

const INITIAL: EmailState = {
  recipient: "",
  subject: "",
  purpose: "",
  details: "",
  tone: "Professional",
  result: null,
};

function EmailPage() {
  const [state, setState] = useLocalStorage<EmailState>("awpa.email", INITIAL);
  const { run, loading, error } = useAi(useServerFn(generateEmail));
  const set = <K extends keyof EmailState>(key: K, value: EmailState[K]) =>
    setState((prev) => ({ ...prev, [key]: value }));

  const canSubmit = state.recipient.trim() !== "" && state.purpose.trim() !== "";

  const generate = async (variation: boolean) => {
    const result = await run({
      recipient: state.recipient,
      subject: state.subject,
      purpose: state.purpose,
      details: state.details,
      tone: state.tone,
      previousBody: variation && state.result ? state.result.body : "",
    });
    if (result) set("result", result);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void generate(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="Smart Email Generator"
        title="Write the email, skip the blank page"
        description="Share who it's for and what it needs to say. You get a personalised draft you can edit, regenerate and copy."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={onSubmit} className="panel space-y-5 p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="recipient">Recipient</Label>
              <Input id="recipient" required placeholder="Priya Shah, Procurement Lead" value={state.recipient} onChange={(e) => set("recipient", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input id="subject" placeholder="Supplier contract renewal" value={state.subject} onChange={(e) => set("subject", e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="purpose">Purpose</Label>
            <Input id="purpose" required placeholder="Ask for a decision on the renewal terms by Friday" value={state.purpose} onChange={(e) => set("purpose", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="details">Key details</Label>
            <Textarea id="details" rows={6} placeholder={"New price is 4% lower\n24-month term\nNeed sign-off before the board meeting on the 14th"} value={state.details} onChange={(e) => set("details", e.target.value)} />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Tone</legend>
            <div className="inline-flex flex-wrap gap-1 rounded-full bg-muted p-1">
              {TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  aria-pressed={state.tone === tone}
                  onClick={() => set("tone", tone)}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                    state.tone === tone ? "bg-card shadow-soft" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tone}
                </button>
              ))}
            </div>
          </fieldset>
          <GenerateButton loading={loading} disabled={!canSubmit}>
            Generate email
          </GenerateButton>
        </form>

        <section className="panel space-y-4 p-6 sm:p-8" aria-label="Generated email">
          {error && <ErrorNotice message={error} />}
          {loading ? (
            <LoadingState label="Writing your email…" />
          ) : state.result ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="out-subject">Subject</Label>
                <Input
                  id="out-subject"
                  value={state.result.subject}
                  onChange={(e) => set("result", { subject: e.target.value, body: state.result?.body ?? "" })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="out-body">Email</Label>
                <Textarea
                  id="out-body"
                  rows={16}
                  className="leading-relaxed"
                  value={state.result.body}
                  onChange={(e) => set("result", { subject: state.result?.subject ?? "", body: e.target.value })}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <CopyButton label="Copy email" text={`Subject: ${state.result.subject}\n\n${state.result.body}`} />
                <Button type="button" variant="outline" size="sm" onClick={() => void generate(true)} disabled={!canSubmit}>
                  <RefreshCw aria-hidden />
                  Regenerate
                </Button>
              </div>
            </>
          ) : (
            <EmptyState icon={Mail} title="Your draft will appear here" description="Fill in the recipient and purpose, choose a tone, then generate. You can edit the result directly." />
          )}
        </section>
      </div>
    </>
  );
}
