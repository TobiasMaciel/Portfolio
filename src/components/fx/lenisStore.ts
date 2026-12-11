import type Lenis from "lenis";

// Single Lenis instance shared by the page, dialogs and in-page links.
let instance: Lenis | null = null;

export const setLenis = (lenis: Lenis | null) => {
  instance = lenis;
};

export const getLenis = () => instance;

/** Smoothly scroll to an element id, through Lenis when it is running. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (instance) instance.scrollTo(el);
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
}

// The 3D console blocks the main thread for a moment while it starts. Lenis
// scrolls from JavaScript, so it waits for the console: until then the
// browser's own scrolling keeps working through the freeze.
let consoleReady = false;
const waiting = new Set<() => void>();

export function markConsoleReady() {
  consoleReady = true;
  waiting.forEach((f) => f());
  waiting.clear();
}

/** Runs `f` once the console has drawn its first frame; returns a cancel function. */
export function onConsoleReady(f: () => void) {
  if (consoleReady) {
    f();
    return () => {};
  }
  waiting.add(f);
  return () => {
    waiting.delete(f);
  };
}
