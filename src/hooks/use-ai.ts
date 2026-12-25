import { useCallback, useState } from "react";

import type { AiResult } from "@/lib/ai-types";

/** Today's date in the visitor's own time zone, for resolving deadlines. */
export function todayLabel() {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Runs one AI request at a time and keeps its loading and error state.
 * `call` is a server function wrapped with useServerFn.
 */
export function useAi<Input, Output>(call: (opts: { data: Input }) => Promise<AiResult<Output>>) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (data: Input): Promise<Output | null> => {
      setLoading(true);
      setError(null);
      try {
        const result = await call({ data });
        if (result.ok) return result.data;
        setError(result.error);
        return null;
      } catch {
        setError("Couldn't reach the AI. Check your connection and try again.");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [call],
  );

  return { run, loading, error };
}
