import { AlertCircle, Loader2, Sparkles, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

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
      <p className="text-xs text-muted-foreground">This can take up to half a minute.</p>
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl border bg-blush px-4 py-3 text-sm">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-blush-ink" aria-hidden />
      <p className="min-w-0 font-medium">{message}</p>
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
