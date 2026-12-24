import { useEffect, useState } from "react";

const PHONE_QUERY = "(max-width: 639px)";

// True at phone width. It is false on the first render, so the pre-rendered page matches, and it
// follows the viewport after mount. Window is read only in an effect, never during render.
export function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const list = window.matchMedia(PHONE_QUERY);
    const update = () => setNarrow(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, []);
  return narrow;
}
