import { useCallback, useEffect, useRef, useState } from "react";

const EVENT = "awpa:storage";

/**
 * State kept in the browser's local storage. Starts from `initial` so the first render
 * matches the server, then loads the saved value; `hydrated` says when that has happened.
 */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [hydrated, setHydrated] = useState(false);
  const latest = useRef<T>(initial);

  useEffect(() => {
    const read = () => {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw !== null) {
          const parsed = JSON.parse(raw) as T;
          latest.current = parsed;
          setValue(parsed);
        }
      } catch {
        // Unreadable or blocked storage: keep the in-memory value.
      }
    };
    read();
    setHydrated(true);
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<{ key: string; source: object }>).detail;
      if (detail.key === key && detail.source !== latest) read();
    };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved =
        typeof next === "function" ? (next as (prev: T) => T)(latest.current) : next;
      latest.current = resolved;
      setValue(resolved);
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved));
        window.dispatchEvent(new CustomEvent(EVENT, { detail: { key, source: latest } }));
      } catch {
        // Storage full or blocked: the value still lives for this visit.
      }
    },
    [key],
  );

  return [value, update, hydrated] as const;
}
