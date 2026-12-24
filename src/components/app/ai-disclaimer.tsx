import { ShieldAlert } from "lucide-react";

export function AiDisclaimer() {
  return (
    <aside
      aria-label="Responsible AI"
      className="mt-10 flex items-start gap-3 rounded-2xl border bg-sand px-4 py-3 text-sm"
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-blush-ink" aria-hidden />
      <p className="min-w-0 text-muted-foreground">
        <span className="font-semibold text-foreground">Responsible AI: </span>
        AI can make mistakes, miss context or invent details. Review every email, summary and
        schedule for accuracy before you send it or act on it, and avoid pasting confidential
        information you are not allowed to share.
      </p>
    </aside>
  );
}
