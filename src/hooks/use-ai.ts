import { useCallback, useState } from "react";

import { useLocalStorage } from "@/hooks/use-local-storage";
import {
  AiError,
  EMPTY_SETTINGS,
  SETTINGS_KEY,
  generateStructured,
  isConnected,
  type AiSettings,
  type StructuredRequest,
} from "@/lib/ai";

export type AiFailure = { message: string; needsSettings: boolean };

export function useAiSettings() {
  return useLocalStorage<AiSettings>(SETTINGS_KEY, EMPTY_SETTINGS);
}

/** Runs one AI request at a time and keeps its loading and error state. */
export function useAi() {
  const [settings, , hydrated] = useAiSettings();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AiFailure | null>(null);

  const run = useCallback(
    async <T>(req: Omit<StructuredRequest, "settings">): Promise<T | null> => {
      setLoading(true);
      setError(null);
      try {
        return await generateStructured<T>({ ...req, settings });
      } catch (err) {
        if (err instanceof AiError) {
          setError({
            message: err.message,
            needsSettings: ["missing_key", "missing_model", "invalid_key"].includes(err.kind),
          });
        } else {
          setError({ message: "Something went wrong. Please try again.", needsSettings: false });
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [settings],
  );

  return { run, loading, error, connected: isConnected(settings), hydrated };
}
