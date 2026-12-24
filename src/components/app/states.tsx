import { Link } from "@tanstack/react-router";
import { AlertCircle, KeyRound, Loader2, Sparkles, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { AiFailure } from "@/hooks/use-ai";

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed bg-background px-6 py-10 text-center">
      <span className="bg-brand flex size-12 items-center justify-center rounded-2xl">
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border bg-background px-6 py-10 text-center"
    >
      <Loader2 className="size-6 animate-spin text-blush-ink" aria-hidden />
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">This usually takes a few seconds.</p>
    </div>
  );
}

export function ErrorNotice({ error }: { error: AiFailure }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border bg-blush px-4 py-3 text-sm">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-blush-ink" aria-hidden />
      <div className="min-w-0">
        <p className="font-medium">{error.message}</p>
        {error.needsSettings && (
          <Link to="/settings" className="mt-1 inline-block font-semibold underline underline-offset-4">
            Open Settings
          </Link>
        )}
      </div>
    </div>
  );
}

/** Shown on every tool while no AI connection is saved. */
export function ConnectNotice() {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)] items-center gap-3 rounded-2xl border bg-butter px-4 py-3 text-sm sm:flex sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <KeyRound className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p className="min-w-0">
          <span className="font-semibold">AI isn't connected yet. </span>
          Add your OpenAI API key to start generating. Nothing here is produced without it.
        </p>
      </div>
      <Button asChild size="sm" className="shrink-0 rounded-full">
        <Link to="/settings">Connect AI</Link>
      </Button>
    </div>
  );
}

export function GenerateButton({
  loading,
  disabled,
  children,
}: {
  loading: boolean;
  disabled?: boolean;
  children: string;
}) {
  return (
    <Button type="submit" size="lg" className="w-full rounded-full sm:w-auto" disabled={loading || disabled}>
      {loading ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
      {loading ? "Generating…" : children}
    </Button>
  );
}
