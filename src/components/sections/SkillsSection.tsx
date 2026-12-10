"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Briefcase, Rocket } from "lucide-react";
import type { ExperienceItem, Project } from "@/types";
import Section from "@/components/ui/Section";
import TechIcon from "@/components/ui/TechIcon";
import { getTechIcon } from "@/components/ui/techIcons";
import { scrollToId } from "@/components/fx/lenisStore";
import { useLanguage } from "@/context/LanguageContext";
import portfolioData from "@/data";

const ease = [0.16, 1, 0.3, 1] as const;

interface Tile {
  name: string;
  family: number;
  n: number;
}

/**
 * The stack as an inventory: one numbered tile per technology, filters by
 * family, and an inspector that shows where each one was used.
 */
export default function SkillsSection({
  projects,
  experiences,
  onOpenProject,
}: {
  projects: Project[];
  experiences: ExperienceItem[];
  onOpenProject: (project: Project) => void;
}) {
  const { isEs, language } = useLanguage();
  const reduceMotion = useReducedMotion();
  const { categories, languages } = portfolioData.skills;
  const [family, setFamily] = useState<number | null>(0);

  const tiles = useMemo<Tile[]>(() => {
    let n = 0;
    return categories.flatMap((c, family) => c.tags.map((name) => ({ name, family, n: ++n })));
  }, [categories]);
  const [active, setActive] = useState<Tile>(tiles[0]);
  // Only one family is on show at a time, so the grid stays short.
  const shown = family === null ? tiles : tiles.filter((t) => t.family === family);
  const pick = (f: number | null) => {
    setFamily(f);
    const first = f === null ? tiles[0] : tiles.find((t) => t.family === f);
    if (first) setActive(first);
  };

  const usage = (skill: string) => ({
    exps: experiences.filter((e) => e.stack.includes(skill)),
    projs: projects.filter((p) => p.stack.includes(skill)),
  });

  const { exps, projs } = usage(active.name);
  const icon = getTechIcon(active.name);
  const tint = icon ? `#${icon.hex}` : "var(--accent)";

  return (
    <Section
      id="habilidades"
      index={4}
      label={isEs ? "Tecnologías" : "Technologies"}
      title={
        isEs ? (
          <>
            El inventario <em>de mi stack</em>
          </>
        ) : (
          <>
            The inventory <em>of my stack</em>
          </>
        )
      }
      intro={
        isEs
          ? `${tiles.length} tecnologías agrupadas en ${categories.length} familias.`
          : `${tiles.length} technologies grouped into ${categories.length} families.`
      }
      note={
        isEs
          ? "Pasá el cursor o enfocá una ficha para ver dónde la usé"
          : "Hover or focus a tile to see where I used it"
      }
    >
      {/* Family filters */}
      <div role="group" aria-label={isEs ? "Filtrar por familia" : "Filter by family"} className="mb-6 flex flex-wrap gap-2">
        {[null, ...categories.map((_, i) => i)].map((f) => {
          const pressed = family === f;
          const label = f === null ? (isEs ? "Todas" : "All") : categories[f].label[language];
          const count = f === null ? tiles.length : categories[f].tags.length;
          return (
            <button
              key={f ?? "all"}
              type="button"
              aria-pressed={pressed}
              onClick={() => pick(f)}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-all duration-500 ease-soft cursor-pointer ${
                pressed ? "bg-ink text-paper" : "bg-surface text-ink/80 shadow-hair hover:text-ink"
              }`}
            >
              {label}
              <small className="font-mono text-[10.5px] opacity-60">{count}</small>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <ul key={family ?? "all"} className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6 xl:grid-cols-8">
          {shown.map((t, i) => {
            const isActive = active.name === t.name;
            return (
              <motion.li
                key={t.name}
                {...(reduceMotion
                  ? {}
                  : {
                      initial: { opacity: 0, y: 14, scale: 0.94 },
                      whileInView: { opacity: 1, y: 0, scale: 1 },
                      viewport: { once: true, margin: "0px" },
                      transition: { duration: 0.6, ease, delay: Math.min(i * 0.02, 0.4) },
                    })}
              >
                <button
                  type="button"
                  onMouseEnter={() => setActive(t)}
                  onFocus={() => setActive(t)}
                  onClick={() => setActive(t)}
                  aria-pressed={isActive}
                  className={`group flex aspect-[1/1.08] w-full flex-col justify-between overflow-hidden rounded-[14px] p-2.5 text-left transition-all duration-500 ease-soft cursor-pointer ${
                    isActive ? "bg-ink text-paper" : "bg-surface text-ink shadow-hair hover:-translate-y-0.5"
                  }`}
                >
                  <span className="flex items-start justify-between">
                    <span className="font-mono text-[10px] opacity-55">{String(t.n).padStart(2, "0")}</span>
                    <TechIcon name={t.name} size={16} className={isActive ? "" : "opacity-70"} />
                  </span>
                  <span className="text-[22px] font-bold leading-none tracking-[-0.04em]">{symbol(t.name)}</span>
                  <span className="truncate text-[10.5px] font-medium opacity-75">{t.name}</span>
                </button>
              </motion.li>
            );
          })}
        </ul>

        {/* Inspector */}
        <aside
          aria-live="polite"
          className="relative overflow-hidden rounded-[22px] bg-surface p-6 shadow-hair lg:sticky lg:top-28"
        >
          <span
            aria-hidden="true"
            // A radial gradient instead of a blur filter: same soft glow, no
            // re-blur every time the colour changes.
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30"
            style={{ background: `radial-gradient(circle, ${tint} 0%, transparent 62%)` }}
          />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active.name}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease }}
              className="relative"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-16 w-16 place-items-center rounded-[18px] bg-paper shadow-hair">
                  <TechIcon name={active.name} size={30} />
                </span>
                <span className="font-mono text-xs text-muted">#{String(active.n).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-5 text-2xl font-bold tracking-[-0.03em]">{active.name}</h3>
              <p className="label-mono mt-1">{categories[active.family].label[language]}</p>

              <div className="mt-6 space-y-5 border-t border-rule pt-5">
                {exps.length === 0 && projs.length === 0 && (
                  <p className="text-sm text-muted">
                    {isEs ? "Uso general / transversal" : "General / cross-functional"}
                  </p>
                )}
                {exps.length > 0 && (
                  <UsageList
                    icon={<Briefcase size={12} aria-hidden="true" />}
                    title={isEs ? "Experiencia" : "Experience"}
                    items={exps.map((e) => ({ key: e.id, label: e.company, onClick: () => scrollToId(`experience-${e.id}`) }))}
                  />
                )}
                {projs.length > 0 && (
                  <UsageList
                    icon={<Rocket size={12} aria-hidden="true" />}
                    title={isEs ? "Proyectos" : "Projects"}
                    items={projs.map((p) => ({ key: p.id, label: p.title, onClick: () => onOpenProject(p) }))}
                  />
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </aside>
      </div>

      {/* Spoken languages */}
      <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-rule pt-6">
        <span className="label-mono mr-2">{isEs ? "Idiomas" : "Languages"}</span>
        {languages.map((lang) => (
          <span key={lang.name.en} className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 shadow-hair">
            <span className="text-sm font-semibold">
              <span aria-hidden="true">{lang.flag}</span> {lang.name[language]}
            </span>
            <span className="font-mono text-[11px] text-muted">{lang.level[language]}</span>
          </span>
        ))}
      </div>
    </Section>
  );
}

function UsageList({
  icon,
  title,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  items: { key: string; label: string; onClick: () => void }[];
}) {
  return (
    <div>
      <p className="label-mono mb-2 flex items-center gap-1.5">
        {icon}
        {title} · {items.length}
      </p>
      <ul>
        {items.map((it) => (
          <li key={it.key}>
            <button
              type="button"
              onClick={it.onClick}
              className="group flex w-full items-center justify-between gap-3 border-t border-rule py-2 text-left text-sm font-medium transition-colors hover:text-accent cursor-pointer"
            >
              <span className="truncate">{it.label}</span>
              <span aria-hidden="true" className="transition-transform duration-500 ease-soft group-hover:translate-x-1">
                →
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Two-letter symbol for a tile, like an element in a periodic table. */
function symbol(name: string) {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  const w = words[0] || name;
  return w[0].toUpperCase() + (w.slice(1).match(/[a-z0-9]/i)?.[0] ?? "").toLowerCase();
}
