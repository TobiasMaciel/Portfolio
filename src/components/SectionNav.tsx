"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll } from "framer-motion";
import { scrollToId } from "@/components/fx/lenisStore";
import { useLanguage } from "@/context/LanguageContext";

const SECTIONS = [
  { id: "experiencia", key: "experience" },
  { id: "proyectos", key: "projects" },
  { id: "educacion", key: "studies" },
  { id: "habilidades", key: "skills" },
  { id: "logros", key: "achievements" },
  { id: "contacto", key: "contact" },
] as const;

/**
 * Floating section menu. Hidden while the hero is on screen; once the hero
 * scrolls away it slides down from the top, highlights the section being
 * read and jumps to any section on click.
 */
export default function SectionNav() {
  const { t, isEs } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const { scrollYProgress } = useScroll();
  // On phones the menu docks at the bottom, clear of the language and theme
  // controls, so it slides up instead of down.
  const [docked, setDocked] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setDocked(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Show once the hero has left the screen
  useEffect(() => {
    const hero = document.getElementById("inicio");
    if (!hero) return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting),
      { rootMargin: "-80px 0px 0px 0px" },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  // Active section: the last one whose top has passed 40% of the screen.
  // An observer with a one-pixel band at that line reports crossings without
  // measuring every section on every scroll frame (which forced a layout).
  useEffect(() => {
    const passed = new Set<string>();
    const pick = () => {
      let current: string | null = null;
      for (const s of SECTIONS) if (passed.has(s.id)) current = s.id;
      setActive(current);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = e.target.id;
          // Passed: reaching into the area above the line, or entirely above it.
          const above = e.boundingClientRect.bottom <= (e.rootBounds?.top ?? 0);
          if (e.isIntersecting || above) passed.add(id);
          else passed.delete(id);
        }
        pick();
      },
      // The root is the top 40% of the viewport; a section counts as passed
      // while any part of it, or anything above it, is inside that area.
      { rootMargin: "0px 0px -60% 0px" },
    );
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // On phones the menu scrolls sideways: keep the active item in view
  useEffect(() => {
    const list = listRef.current;
    if (!active || !list) return;
    const item = list.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!item) return;
    // Scroll only the list, never the page
    list.scrollTo({
      left: item.offsetLeft - list.clientWidth / 2 + item.clientWidth / 2,
      behavior: "smooth",
    });
  }, [active, visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.nav
          aria-label={isEs ? "Secciones" : "Sections"}
          initial={{ y: docked ? 80 : -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: docked ? 80 : -80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          // Phones: centred at the bottom, like a tab bar. Tablets: from the left
          // edge up to the language/theme controls. Desktop: centred on top.
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex justify-center sm:inset-x-auto sm:bottom-auto sm:left-4 sm:right-[11rem] sm:top-8 sm:block lg:left-1/2 lg:right-auto lg:-translate-x-1/2"
        >
          <div className="relative flex w-fit max-w-full items-center overflow-hidden rounded-full bg-surface/95 p-1 shadow-hair lg:bg-surface/80 lg:backdrop-blur-md">
            <motion.span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-accent"
              style={{ scaleX: scrollYProgress }}
            />
            <ul
              ref={listRef}
              className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SECTIONS.map((s, i) => {
                const isActive = active === s.id;
                return (
                  <li key={s.id} data-id={s.id} className="shrink-0">
                    <a
                      href={`#${s.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToId(s.id);
                      }}
                      aria-current={isActive ? "location" : undefined}
                      className={`relative flex h-9 items-center rounded-full px-3.5 text-sm font-semibold transition-colors ${
                        isActive ? "text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="section-nav-active"
                          className="absolute inset-0 rounded-full bg-ink/[0.07]"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        />
                      )}
                      <span className="relative">
                        <span className="mr-1.5 font-mono text-[10px] opacity-50">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {t(s.key)}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
