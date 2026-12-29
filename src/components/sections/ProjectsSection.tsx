"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, FileText, Images, Play, Plus } from "lucide-react";
import type { Project } from "@/types";
import StackList from "@/components/ui/StackList";
import { GitHubIcon } from "@/components/ui/icons";
import { button } from "@/components/ui/styles";
import { isPdf, useSwipe } from "@/components/ui/useSwipe";
import Section, { ArrowIcon } from "@/components/ui/Section";

/** Cartridges that fit on the shelf at once; with more, it becomes a ring. */
const SHELF = 9;

const FEATURED_IDS = [
  "muro",
  "rivly",
  "sunline",
  "tarjeta-roja",
  "checkpnt",
  "dosel",
  "deuce",
  "datebox",
  "elepad",
  "cubesat",
];

/**
 * A shelf of game cartridges, one per project, standing side by side with the
 * title on the spine. Opening one widens it into a label with the project.
 * On phones the cartridges lie down and open downwards.
 */
export default function ProjectsSection({
  projects,
  isEs,
  onOpenProject,
}: {
  projects: Project[];
  isEs: boolean;
  onOpenProject: (project: Project) => void;
}) {
  const [filter, setFilter] = useState<"featured" | "all">("featured");
  const featured = FEATURED_IDS.map((id) => projects.find((p) => p.id === id)).filter(
    (p): p is Project => Boolean(p),
  );
  const visible = filter === "all" ? projects : featured;
  const [openId, setOpenId] = useState<string | null>(visible[0]?.id ?? null);
  const open = visible.some((p) => p.id === openId) ? openId : (visible[0]?.id ?? null);
  const openIndex = Math.max(0, visible.findIndex((p) => p.id === open));
  const n = visible.length;
  const crowded = n > SHELF;
  // With too many for one shelf it turns into a ring around the open
  // cartridge: each one sits at its distance from it, from -n/2 to n/2, so
  // stepping past the last brings the first in from the right with no jump.
  const place = (i: number) => {
    if (!crowded) return i;
    const d = (((i - openIndex) % n) + n) % n;
    return d > n / 2 ? d - n : d;
  };
  const half = Math.floor(SHELF / 2);
  const step = (by: number) => setOpenId(visible[(openIndex + by + n) % n].id);

  const filters = [
    {
      value: "featured" as const,
      label: isEs ? "Destacados" : "Featured",
      count: featured.length,
    },
    { value: "all" as const, label: isEs ? "Todos" : "All", count: projects.length },
  ];

  return (
    <Section
      id="proyectos"
      index={2}
      label={isEs ? "Proyectos" : "Projects"}
      title={
        isEs ? (
          <>
            Cosas que <em>construí</em>
          </>
        ) : (
          <>
            Things I&apos;ve <em>built</em>
          </>
        )
      }
      intro={
        isEs
          ? "Productos en producción, investigación y trabajos de la facultad."
          : "Products in production, research and university work."
      }
      note={isEs ? "Elegí un cartucho para abrirlo" : "Pick a cartridge to open it"}
      aside={
        <div
          role="group"
          aria-label={isEs ? "Filtrar proyectos" : "Filter projects"}
          className="relative flex w-fit rounded-full bg-surface p-1 shadow-hair"
        >
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              aria-pressed={filter === f.value}
              className={`relative flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer ${
                filter === f.value ? "text-paper" : "text-muted hover:text-ink"
              }`}
            >
              {filter === f.value && (
                <motion.span
                  layoutId="project-filter"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                />
              )}
              <span className="relative">{f.label}</span>
              <span className="relative font-mono text-[10.5px] opacity-60">{f.count}</span>
            </button>
          ))}
        </div>
      }
    >
      <div className="mb-4 hidden items-center justify-end gap-1 lg:flex">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={isEs ? "Proyecto anterior" : "Previous project"}
          className="group grid h-9 w-9 place-items-center rounded-full text-muted transition-colors duration-300 hover:text-ink cursor-pointer"
        >
          <ArrowLeft
            size={18}
            strokeWidth={1.5}
            aria-hidden="true"
            className="transition-transform duration-500 ease-soft group-hover:-translate-x-0.5"
          />
        </button>
        <span className="label-mono w-16 text-center tabular-nums" aria-live="polite">
          {String(openIndex + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={isEs ? "Proyecto siguiente" : "Next project"}
          className="group grid h-9 w-9 place-items-center rounded-full text-muted transition-colors duration-300 hover:text-ink cursor-pointer"
        >
          <ArrowRight
            size={18}
            strokeWidth={1.5}
            aria-hidden="true"
            className="transition-transform duration-500 ease-soft group-hover:translate-x-0.5"
          />
        </button>
      </div>
      <ul
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            step(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        className="flex flex-col gap-2 lg:-mr-2 lg:h-[min(78svh,640px)] lg:flex-row lg:gap-0"
      >
        {/* Phones list every project; desktop shows the shelf around the open one. */}
        {visible.map((p, i) => (
          <Cartridge
            key={p.id}
            project={p}
            index={i}
            total={n}
            isOpen={open === p.id}
            place={place(i) + n}
            offShelf={Math.abs(place(i)) > half && crowded}
            onToggle={() => setOpenId(p.id)}
            onOpen={() => onOpenProject(p)}
            isEs={isEs}
          />
        ))}
      </ul>
    </Section>
  );
}

function Cartridge({
  project: p,
  index,
  total,
  isOpen,
  place,
  offShelf,
  onToggle,
  onOpen,
  isEs,
}: {
  project: Project;
  index: number;
  total: number;
  isOpen: boolean;
  /** Order on the desktop shelf. */
  place: number;
  /** Too far from the open one: folded away on desktop. */
  offShelf: boolean;
  onToggle: () => void;
  onOpen: () => void;
  isEs: boolean;
}) {
  const num = String(index + 1).padStart(2, "0");
  const panelId = `cartridge-${p.id}`;
  const pictures = p.images.filter((img) => !isPdf(img));
  const docs = p.images.filter(isPdf).length;

  return (
    <li
      style={{ "--place": place } as React.CSSProperties}
      aria-hidden={offShelf || undefined}
      className={`relative overflow-hidden rounded-[22px] transition-[flex-grow,margin,opacity,visibility,box-shadow,background-color] duration-[800ms] ease-soft lg:order-[var(--place)] lg:min-w-0 lg:basis-0 ${
        isOpen ? "bg-ink shadow-lift" : "bg-surface shadow-hair hover:bg-paper"
      } ${
        offShelf
          ? "lg:invisible lg:mr-0 lg:grow-0 lg:opacity-0"
          : `lg:mr-2 ${isOpen ? "lg:grow-[12]" : "lg:grow"}`
      }`}
    >
      {/* The spine: number, grip, title on a sticker and a plus. */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className={`group flex w-full items-center gap-4 px-4 py-4 text-left transition-opacity duration-500 ease-soft cursor-pointer lg:absolute lg:inset-0 lg:flex-col lg:justify-between lg:px-0 lg:py-5 lg:text-center ${
          isOpen ? "text-paper" : "text-ink"
        } ${
          isOpen ? "lg:pointer-events-none lg:opacity-0" : ""
        }`}
      >
        <span className="font-mono text-xs opacity-70">{num}</span>
        {/* Label: the same size on every cartridge, title read bottom to top. */}
        <span className="flex min-w-0 flex-1 items-center lg:my-4 lg:w-[calc(100%-18px)] lg:items-end lg:justify-center lg:overflow-hidden lg:rounded-[10px] lg:bg-paper lg:py-4 lg:shadow-hair">
          <span className="truncate text-[15px] font-semibold tracking-[-0.02em] text-current lg:max-h-full lg:text-ink lg:[writing-mode:vertical-rl] lg:rotate-180">
            {p.title}
          </span>
        </span>
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full shadow-[inset_0_0_0_1px_currentColor] transition-transform duration-500 ease-soft group-hover:rotate-90 ${
            isOpen ? "rotate-45 lg:rotate-0" : ""
          }`}
        >
          <Plus size={16} aria-hidden="true" />
        </span>
      </button>

      {/* The open label. On desktop it fills the widened cartridge. */}
      <div
        id={panelId}
        role="region"
        aria-label={p.title}
        className={`grid transition-[grid-template-rows,opacity] duration-700 ease-soft lg:absolute lg:inset-2.5 lg:block ${
          isOpen
            ? "grid-rows-[1fr] opacity-100 lg:delay-200"
            : "pointer-events-none grid-rows-[0fr] opacity-0 lg:delay-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden lg:h-full">
          <div className="m-2.5 mt-0 grid overflow-hidden rounded-[16px] bg-paper text-ink lg:m-0 lg:h-full lg:min-w-[540px] xl:min-w-[640px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="flex min-h-0 flex-col">
              {/* Text scrolls if it runs long; the actions below stay in view. */}
              <div className="min-h-0 flex-1 px-6 pt-6 lg:overflow-y-auto lg:px-8 lg:pt-8 xl:px-10 xl:pt-10">
                <p className="label-mono flex items-center justify-between gap-4">
                  <span>
                    {num} / {String(total).padStart(2, "0")}
                  </span>
                  <span>{p.period}</span>
                </p>
                <h3 className="title-display mt-5 text-[clamp(1.75rem,2.3vw,2.25rem)] leading-[1.02]">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm font-semibold text-accent">{p.role}</p>
                {p.subtitle && p.subtitle !== p.title && (
                  <p className="label-mono mt-1">{p.subtitle}</p>
                )}
                <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-ink/75">{p.summary}</p>
                <div className="mt-5 pb-2">
                  <StackList items={p.stack} limit={6} isEs={isEs} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 p-6 pt-5 lg:px-8 lg:pb-8 xl:px-10 xl:pb-10">
                <button type="button" onClick={onOpen} className={button.primary}>
                  {isEs ? "Ver proyecto" : "View project"}
                  <ArrowIcon />
                </button>
                {p.demo && (
                  <a
                    href={p.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${isEs ? "Demo en vivo de" : "Live demo of"} ${p.title}`}
                    title={isEs ? "Demo en vivo" : "Live demo"}
                    className={button.icon}
                  >
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </a>
                )}
                {p.video && (
                  <a
                    href={p.video}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${isEs ? "Video de" : "Video of"} ${p.title}`}
                    title="Video"
                    className={button.icon}
                  >
                    <Play size={18} aria-hidden="true" />
                  </a>
                )}
                {p.github && (
                  <a
                    href={p.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${p.title} ${isEs ? "en" : "on"} GitHub`}
                    className={button.icon}
                  >
                    <GitHubIcon size={18} />
                  </a>
                )}
                {p.appstore && (
                  <a
                    href={p.appstore}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={button.secondary}
                  >
                    App Store
                  </a>
                )}
                {p.googleplay && (
                  <a
                    href={p.googleplay}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={button.secondary}
                  >
                    Google Play
                  </a>
                )}
              </div>
            </div>
            <ProjectImage pictures={pictures} docs={docs} title={p.title} isEs={isEs} />
          </div>
        </div>
      </div>
    </li>
  );
}

/** Image carousel inside an open cartridge. */
function ProjectImage({
  pictures,
  docs,
  title,
  isEs,
}: {
  pictures: string[];
  docs: number;
  title: string;
  isEs: boolean;
}) {
  const [index, setIndex] = useState(0);
  const n = pictures.length;
  const go = (step: number) => setIndex((i) => (i + step + n) % n);
  const swipe = useSwipe({ onPrev: () => go(-1), onNext: () => go(1) });
  const src = pictures[index];

  const arrow =
    "absolute top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-ink shadow-hair transition-all duration-500 ease-soft hover:bg-ink hover:text-paper focus-visible:opacity-100 sm:opacity-0 sm:group-hover/img:opacity-100 cursor-pointer";

  return (
    <div
      {...(n > 1 ? swipe : {})}
      className="group/img relative aspect-[16/11] select-none overflow-hidden bg-surface shadow-[inset_1px_0_0_var(--rule)] lg:aspect-auto"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-70 [background-image:radial-gradient(var(--rule)_1px,transparent_1px)] [background-size:18px_18px]"
      />
      {src ? (
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={src}
            className="absolute inset-0"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <Image
              src={src}
              alt={`${title}, ${isEs ? "imagen" : "image"} ${index + 1}`}
              fill
              sizes="(min-width: 1024px) 40vw, 90vw"
              draggable={false}
              className="object-contain p-6 drop-shadow-[0_24px_40px_rgba(0,0,0,0.25)] lg:p-10"
            />
          </motion.div>
        </AnimatePresence>
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-accent">
          <FileText size={48} aria-hidden="true" />
        </span>
      )}

      <span className="absolute left-4 top-4 z-10 flex gap-2">
        {n > 1 && (
          <span className="label-mono flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-[10px] text-ink shadow-hair">
            <Images size={12} aria-hidden="true" />
            {n}
          </span>
        )}
        {docs > 0 && (
          <span className="label-mono flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-[10px] text-ink shadow-hair">
            <FileText size={12} aria-hidden="true" />
            {isEs ? "Informe" : "Report"}
          </span>
        )}
      </span>

      {n > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={isEs ? "Imagen anterior" : "Previous image"}
            className={`${arrow} left-4`}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={isEs ? "Imagen siguiente" : "Next image"}
            className={`${arrow} right-4`}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <span className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-1.5 rounded-full bg-surface px-2.5 py-1.5 shadow-hair">
            {pictures.map((img, i) => (
              <button
                key={img}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${isEs ? "Ver imagen" : "Show image"} ${i + 1}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  i === index ? "w-5 bg-ink" : "w-1.5 bg-ink/25 hover:bg-ink/50"
                }`}
              />
            ))}
          </span>
        </>
      )}
    </div>
  );
}
