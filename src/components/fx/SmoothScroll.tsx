"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { onConsoleReady, setLenis } from "./lenisStore";

// Start anyway if the console never reports (no WebGL, a very slow device)
const FALLBACK_MS = 10000;

/**
 * Inertial page scrolling. Off when the visitor asks for reduced motion, and
 * held back until the 3D console has started (see onConsoleReady).
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let lenis: Lenis | null = null;
    const start = () => {
      if (lenis) return;
      lenis = new Lenis({
        autoRaf: true,
        duration: 1.15,
        anchors: true,
        // Modals, lightbox and tooltips keep their own native scrolling
        prevent: (node) => Boolean(node.closest?.("[role=dialog], [data-lenis-prevent]")),
      });
      setLenis(lenis);
    };
    const cancel = onConsoleReady(start);
    const timer = setTimeout(start, FALLBACK_MS);

    return () => {
      cancel();
      clearTimeout(timer);
      setLenis(null);
      lenis?.destroy();
    };
  }, []);

  return null;
}
