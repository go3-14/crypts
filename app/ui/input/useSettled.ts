import { useEffect, useState } from "react";

// The polite region waits 300ms after the last change, so a screen reader does not announce each
// keystroke. The visible message is always immediate.
export function useSettled(value: string, delay: number): string {
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
