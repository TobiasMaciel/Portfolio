"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { scrollToId } from "@/components/fx/lenisStore";
import portfolioData from "@/data";
import type { Project } from "@/types";
import { ScreenEngine, type ConsoleButton, type EggKind } from "./screenEngine";
import type { PressedMap } from "./ConsoleScene";

// three.js only runs in the browser, so the scene is never prerendered.
const ConsoleScene = dynamic(() => import("./ConsoleScene"), {
  ssr: false,
  loading: () => null,
});

export const SECTIONS = [
  ["experiencia", "experience"],
  ["proyectos", "projects"],
  ["educacion", "studies"],
  ["habilidades", "skills"],
  ["logros", "achievements"],
  ["contacto", "contact"],
] as const;

const KEYS: Record<string, ConsoleButton> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Enter: "a",
  z: "a",
  Z: "a",
  " ": "a",
  Escape: "b",
  Backspace: "b",
  x: "b",
  X: "b",
  s: "start",
  S: "start",
  Shift: "select",
  r: "reset",
  R: "reset",
};

/**
 * The keychain console with its screen wired to the portfolio: the main menu
 * scrolls to page sections and a project's page opens its case study. The
 * keyboard drives it only while it has focus, so arrows and space keep
 * scrolling the page otherwise.
 */
export default function ConsoleCanvas({
  projects,
  onOpenProject,
  className = "",
  hintClassName = "",
}: {
  projects: Project[];
  onOpenProject?: (p: Project) => void;
  className?: string;
  hintClassName?: string;
}) {
  const { language, setLanguage, t } = useLanguage();
  const es = language === "es";
  const engine = useMemo(() => new ScreenEngine(), []);
  const pressed = useRef<PressedMap>({});
  const root = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [inView, setInView] = useState(false);
  const [focused, setFocused] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    engine.setData({
      lang: language,
      name: "TOBIAS",
      about: [portfolioData.hero.description[language], portfolioData.hero.role[language]],
      sections: SECTIONS.map(([id, key]) => ({ id, label: t(key) })),
      projects: projects.map((p) => ({
        title: p.title,
        role: p.role,
        period: p.period,
        summary: p.summary,
        stack: p.stack,
      })),
    });
    engine.setCallbacks({
      onOpenProject: onOpenProject
        ? (i) => {
            const p = projects[i];
            if (p) onOpenProject(p);
          }
        : undefined,
      onNavigate: (id) => scrollToId(id),
    });
  }, [engine, language, projects, onOpenProject, t]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Start the scene once the page has loaded and the browser is idle: it
  // blocks the main thread for a moment, so it waits for the loader to leave.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    let idle = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      if ("requestIdleCallback" in window) {
        idle = window.requestIdleCallback(() => setMounted(true), { timeout: 2000 });
      } else timer = setTimeout(() => setMounted(true), 300);
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      if (idle) window.cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);

  // Stop rendering while the console is off screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "100px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onButton = useCallback(
    (b: ConsoleButton) => {
      // Sinks the matching 3D button until the key or pointer is released.
      pressed.current[b] = true;
      if (b === "select") setLanguage(language === "es" ? "en" : "es");
      else engine.input(b);
      setStatus(engine.describe());
    },
    [engine, language, setLanguage],
  );

  const onEgg = useCallback(
    (k: EggKind) => {
      engine.easter(k);
      setStatus(engine.describe());
    },
    [engine],
  );

  useEffect(() => {
    const release = () => {
      pressed.current = {};
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("blur", release);
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const b = KEYS[e.key];
    if (!b || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat || ["up", "down", "left", "right"].includes(b)) onButton(b);
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    const b = KEYS[e.key];
    if (b) pressed.current[b] = false;
  };

  return (
    <div
      ref={root}
      tabIndex={0}
      role="application"
      aria-roledescription={es ? "consola" : "console"}
      aria-label={
        es
          ? "Consola del portfolio. Flechas para elegir, Enter para abrir, Escape para volver."
          : "Portfolio console. Arrows to choose, Enter to open, Escape to go back."
      }
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPointerDown={() => root.current?.focus({ preventScroll: true })}
      className={`select-none outline-none ${className}`}
    >
      {mounted && (
        <ConsoleScene
          engine={engine}
          pressed={pressed}
          onButton={onButton}
          reducedMotion={reducedMotion}
          active={inView}
          onEgg={onEgg}
        />
      )}
      <p className={`label-mono pointer-events-none ${hintClassName}`}>
        {focused
          ? es
            ? "Flechas · Enter (A) · Esc (B) · Shift idioma"
            : "Arrows · Enter (A) · Esc (B) · Shift language"
          : es
            ? "Arrastrá para girar · Hay 4 secretos colgando del llavero"
            : "Drag to spin · 4 secrets hang from the keyring"}
      </p>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
