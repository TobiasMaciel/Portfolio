"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, FileText, Images, Plus } from "lucide-react";
import type { Project } from "@/types";
import StackList from "@/components/ui/StackList";
import { GitHubIcon } from "@/components/ui/icons";
import { button } from "@/components/ui/styles";
import { isPdf, useSwipe } from "@/components/ui/useSwipe";
import Section, { ArrowIcon } from "@/components/ui/Section";
import ProjectShowcase from "./ProjectShowcase";

const FEATURED_IDS = ["muro", "sunline", "checkpnt", "dosel", "datebox", "elepad", "cubesat", "sgi"];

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
      note={
        filter === "all"
          ? isEs ? "Tocá un proyecto para verlo completo" : "Tap a project to see it in full"
          : isEs ? "Elegí un cartucho para abrirlo" : "Pick a cartridge to open it"
      }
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
      {filter === "all" ? (
        <ProjectGrid projects={visible} isEs={isEs} onOpenProject={onOpenProject} />
      ) : (
        <ul className="flex flex-col gap-2 lg:h-[min(78svh,640px)] lg:flex-row">
          {visible.map((p, i) => (
            <Cartridge
              key={p.id}
              project={p}
              index={i}
              total={visible.length}
              isOpen={open === p.id}
              onToggle={() => setOpenId(p.id)}
              onOpen={() => onOpenProject(p)}
              isEs={isEs}
            />
          ))}
        </ul>
      )}
      <ProjectShowcase projects={featured} isEs={isEs} onOpenProject={onOpenProject} />
    </Section>
  );
}

/**
 * Every project at once: too many for the shelf, so they lie in a grid of
 * cards with their cover, and each opens the full case study.
 */
function ProjectGrid({
  projects,
  isEs,
  onOpenProject,
}: {
  projects: Project[];
  isEs: boolean;
  onOpenProject: (project: Project) => void;
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {projects.map((p, i) => {
        const cover = p.images.find((img) => !isPdf(img));
        return (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onOpenProject(p)}
              className="group flex h-full w-full flex-col overflow-hidden rounded-[22px] bg-surface text-left shadow-hair transition-all duration-700 ease-soft hover:-translate-y-1 hover:shadow-lift cursor-pointer"
            >
              <span className="relative block aspect-[16/10] overflow-hidden bg-paper">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 opacity-70 [background-image:radial-gradient(var(--rule)_1px,transparent_1px)] [background-size:18px_18px]"
                />
                {cover ? (
                  <Image
                    src={cover}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"
                    className="object-contain p-4 drop-shadow-[0_16px_28px_rgba(0,0,0,0.2)] transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.04]"
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center p-6 text-center">
                    <span className="title-display text-[1.75rem] leading-[1.02] text-ink/80">{p.title}</span>
                  </span>
                )}
                <span className="label-mono absolute left-3 top-3 rounded-full bg-surface px-2.5 py-1 text-[10px] text-ink shadow-hair">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </span>
              <span className="flex flex-1 flex-col p-5">
                <span className="label-mono">{p.period}</span>
                <span className="mt-2 text-lg font-semibold leading-tight tracking-[-0.02em] text-ink">
                  {p.title}
                </span>
                <span className="mt-1 text-[13px] font-semibold text-accent">{p.role}</span>
                <span className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink/70">{p.summary}</span>
                <span className="mt-auto flex items-center gap-2 pt-5 text-sm font-semibold text-accent">
                  {isEs ? "Ver proyecto" : "View project"}
                  <ArrowIcon />
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Cartridge({
  project: p,
  index,
  total,
  isOpen,
  onToggle,
  onOpen,
  isEs,
}: {
  project: Project;
  index: number;
  total: number;
  isOpen: boolean;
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
      className={`relative overflow-hidden rounded-[22px] transition-[flex-grow,box-shadow,background-color] duration-[900ms] ease-soft lg:min-w-0 lg:basis-0 ${
        isOpen ? "bg-ink shadow-lift lg:grow-[12]" : "bg-surface shadow-hair hover:bg-paper lg:grow"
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
