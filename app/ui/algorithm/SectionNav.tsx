import { useEffect, useRef, useState, type CSSProperties } from "react";

export type SectionItem = { id: string; label: string };

// The page passes its sections in page order, one object per section:
//   { id: "overview", label: "Overview" },
//   { id: "how-it-works", label: "How it works" },
//   { id: "what-it-leaks", label: "What it leaks" },
//   { id: "how-it-breaks", label: "How it breaks" },

// Header 56px + navigation 48px + 16px on desktop, and 56 + 44 + 16 on phone.
const DESKTOP_MARGIN = 120;
const PHONE_MARGIN = 116;
const PHONE_QUERY = "(max-width: 639px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
// A programmatic scroll that never reaches its target releases the lock after this long.
const SCROLL_LOCK_MS = 3000;

function useMediaMatch(query: string): boolean {
  const [matched, setMatched] = useState(false);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatched(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matched;
}

// The section whose top has crossed the margin is the last one that has crossed it.
// Before any section crosses, the first section is active.
function computeActive(
  ids: readonly string[],
  margin: number,
): string | undefined {
  let active: string | undefined = ids[0];
  for (const id of ids) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= margin + 0.5) {
      active = id;
    }
  }
  return active;
}

export function SectionNav({ sections }: { sections: readonly SectionItem[] }) {
  const phone = useMediaMatch(PHONE_QUERY);
  const margin = phone ? PHONE_MARGIN : DESKTOP_MARGIN;
  const idsKey = sections.map((section) => section.id).join(",");

  const [active, setActive] = useState<string | undefined>(sections[0]?.id);
  const navRef = useRef<HTMLElement>(null);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());
  // Set by a click until the programmatic scroll reaches its target, so the
  // scroll events it causes do not move the active state away from the click.
  const scrollLock = useRef<{ id: string; started: number } | null>(null);

  // Scroll-driven active state. The IntersectionObserver fires when a section
  // enters or leaves the band at the margin; each callback recomputes from the
  // section tops, so the change happens exactly when a top crosses the margin.
  useEffect(() => {
    const ids = idsKey.split(",").filter((id) => id !== "");
    // The document's scroll padding carries the margin. A scroll-margin on the
    // sections as well would stack with it: scrollIntoView then lands a section
    // at twice the margin (measured at 240px), so the sections carry none.
    const root = document.documentElement;
    const previousPadding = root.style.scrollPaddingTop;
    root.style.scrollPaddingTop = `${margin}px`;

    const sectionElements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    let frame = 0;
    const update = () => {
      frame = 0;
      const lock = scrollLock.current;
      if (lock) {
        const target = document.getElementById(lock.id);
        const settled =
          target !== null &&
          Math.abs(target.getBoundingClientRect().top - margin) <= 2;
        if (!settled && Date.now() - lock.started < SCROLL_LOCK_MS) {
          return;
        }
        scrollLock.current = null;
      }
      setActive(computeActive(ids, margin));
    };
    const schedule = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(update);
      }
    };

    const observer = new IntersectionObserver(schedule, {
      rootMargin: `-${margin}px 0px -60% 0px`,
    });
    for (const el of sectionElements) {
      observer.observe(el);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }
      root.style.scrollPaddingTop = previousPadding;
    };
  }, [idsKey, margin]);

  // On phone the strip scrolls inside itself so the active item stays in view.
  // Only the strip moves; the page does not scroll.
  useEffect(() => {
    const strip = navRef.current;
    const button =
      active === undefined ? undefined : buttonRefs.current.get(active);
    if (!strip || !button || strip.scrollWidth <= strip.clientWidth) {
      return;
    }
    const stripRect = strip.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const offset = buttonRect.left - stripRect.left;
    strip.scrollLeft += offset - (strip.clientWidth - button.offsetWidth) / 2;
  }, [active]);

  function handleSelect(id: string) {
    setActive(id);
    const target = document.getElementById(id);
    if (!target) return;
    scrollLock.current = { id, started: Date.now() };
    const reduced = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    target.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
  }

  const navStyle = {
    "--section-scroll-margin": `${margin}px`,
  } as CSSProperties;

  return (
    <nav
      aria-label="Sections"
      className="section-nav"
      ref={navRef}
      style={navStyle}
    >
      <div className="section-nav__list">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className="section-nav__item"
            aria-current={section.id === active ? "true" : undefined}
            ref={(node) => {
              if (node) {
                buttonRefs.current.set(section.id, node);
              } else {
                buttonRefs.current.delete(section.id);
              }
            }}
            onClick={() => handleSelect(section.id)}
          >
            {section.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
