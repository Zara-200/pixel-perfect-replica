import { Link } from "@tanstack/react-router";

import { useAi } from "@/hooks/use-ai";
import { cn } from "@/lib/utils";

export function ConnectionPill() {
  const { connected, hydrated } = useAi();
  if (!hydrated) return null;
  return (
    <Link
      to="/settings"
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        connected ? "bg-butter hover:bg-butter/70" : "bg-blush hover:bg-blush/70",
      )}
    >
      <span
        className={cn("size-2 rounded-full", connected ? "bg-butter-ink" : "bg-blush-ink")}
        aria-hidden
      />
      {connected ? "AI connected" : "AI not connected"}
    </Link>
  );
}
