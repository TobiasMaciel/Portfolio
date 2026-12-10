"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion, useScroll } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { getExperienceTotal } from "@/data/content";
import CompanyLogo from "@/components/ui/CompanyLogo";
import type { ExperienceItem, Project } from "@/types";
import Section, { ArrowIcon } from "@/components/ui/Section";
import StackList from "@/components/ui/StackList";
import { button } from "@/components/ui/styles";

/**
 * Timeline: the year sits big on the left, a spine runs down the middle and
 * fills as you scroll, and each role lights up as the fill reaches it.
 */
export default function ExperienceSection({
  experiences,
  projects,
  isEs,
  onOpenExperience,
  onOpenProject,
}: {
  experiences: ExperienceItem[];
  projects: Project[];
  isEs: boolean;
  onOpenExperience: (exp: ExperienceItem) => void;
  onOpenProject: (project: Project) => void;
}) {
  const total = getExperienceTotal(isEs ? "es" : "en");
  const listRef = useRef<HTMLOListElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 0.6", "end 0.6"],
  });

  return (
    <Section
      id="experiencia"
      index={1}
      label={isEs ? "Experiencia" : "Experience"}
      title={
        isEs ? (
          <>
            El camino <em>hasta hoy</em>
          </>
        ) : (
          <>
            The path <em>so far</em>
          </>
        )
      }
      intro={
        isEs
          ? `${total.exact} de experiencia profesional en desarrollo de software, agentes de IA y sistemas en producción.`
          : `${total.exact} of professional experience in software development, AI agents and production systems.`
      }
      note={isEs ? "La línea se dibuja mientras bajás" : "The spine draws itself as you scroll"}
    >
      <ol ref={listRef} className="relative [--dot:20px] sm:[--dot:200px]">
        {/* Spine and its scroll-linked fill. */}
        <span
          aria-hidden="true"
          className="absolute bottom-2 left-[calc(var(--dot)-1px)] top-2 w-px bg-line/50 sm:left-[calc(var(--dot)+21px)]"
        />
        <motion.span
          aria-hidden="true"
          className="absolute bottom-2 left-[calc(var(--dot)-1px)] top-2 w-px origin-top bg-accent sm:left-[calc(var(--dot)+21px)]"
          style={{ scaleY: reduceMotion ? 1 : scrollYProgress }}
        />
        {experiences.map((exp, index) => (
          <Role
            key={exp.id}
            exp={exp}
            isCurrent={index === 0}
            projects={projects}
            isEs={isEs}
            onOpenExperience={onOpenExperience}
            onOpenProject={onOpenProject}
          />
        ))}
      </ol>
    </Section>
  );
}

function Role({
  exp,
  isCurrent,
  projects,
  isEs,
  onOpenExperience,
  onOpenProject,
}: {
  exp: ExperienceItem;
  isCurrent: boolean;
  projects: Project[];
  isEs: boolean;
  onOpenExperience: (exp: ExperienceItem) => void;
  onOpenProject: (project: Project) => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  // Lit once the spine's fill line (60% down the screen) has passed it.
  const lit = useInView(ref, { once: true, margin: "0px 0px -40% 0px" });
  const year = exp.period.match(/\d{4}/)?.[0];
  const related = (exp.relatedProjectIds ?? [])
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is Project => Boolean(p));

  return (
    <li
      ref={ref}
      id={`experience-${exp.id}`}
      className="relative grid scroll-mt-28 grid-cols-[var(--dot)_minmax(0,1fr)] pb-16 sm:grid-cols-[var(--dot)_44px_minmax(0,1fr)] sm:pb-20"
    >
      {/* Year and dates. On phones they sit above the role. */}
      <div className="col-span-2 mb-4 pl-10 sm:col-span-1 sm:mb-0 sm:pl-0 sm:pt-0.5 sm:text-right">
        {year && (
          <b
            className={`block text-[26px] font-bold leading-none tracking-[-0.04em] transition-colors duration-700 ease-soft ${
              lit ? "text-ink" : "text-ink/25"
            }`}
          >
            {year}
          </b>
        )}
        <p className="label-mono mt-1.5">{exp.period}</p>
        <p className="label-mono" suppressHydrationWarning>
          {exp.duration}
        </p>
      </div>

      {/* Dot on the spine. */}
      <span
        aria-hidden="true"
        className={`absolute left-[calc(var(--dot)-7px)] top-1.5 h-3.5 w-3.5 rounded-full transition-all duration-500 ease-soft sm:static sm:mt-1.5 sm:justify-self-center ${
          lit
            ? `bg-accent ${isCurrent ? "ring-[6px] ring-accent/15" : ""}`
            : "bg-paper shadow-[inset_0_0_0_1px_var(--line)]"
        }`}
      />

      <div
        className={`col-start-2 pl-8 transition-all duration-700 ease-soft sm:col-start-3 sm:pl-2 ${
          lit ? "translate-x-0 opacity-100" : "-translate-x-1.5 opacity-50"
        }`}
      >
        <div className="flex items-center gap-4">
          {exp.logo && <CompanyLogo logo={exp.logo} name={exp.company} size={isCurrent ? 56 : 48} />}
          <div className="min-w-0">
            <h3 className="flex flex-wrap items-center gap-3 text-2xl font-bold leading-tight tracking-[-0.03em] sm:text-[28px]">
              {exp.company}
              {isCurrent && (
                <span className="label-mono rounded-full bg-accent px-2.5 py-1 text-[10px] text-on-accent">
                  {isEs ? "Puesto actual" : "Current role"}
                </span>
              )}
            </h3>
            <p className="mt-1 font-medium text-accent">{exp.role}</p>
          </div>
        </div>

        <ul className="mt-5 max-w-[75ch] space-y-2.5">
          {exp.bullets.map((b, i) => (
            <li key={i} className="grid grid-cols-[22px_1fr] text-[15px] leading-relaxed text-ink/75">
              <span aria-hidden="true" className="label-mono pt-[3px] text-[10px]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{b}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5">
          <StackList items={exp.stack} limit={5} isEs={isEs} tone={isCurrent ? "accent" : "neutral"} />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => onOpenExperience(exp)} className={button.text}>
            {isEs ? "Ver detalle del puesto" : "View role details"}
            <ArrowIcon />
          </button>
          {related.map((p) => (
            <button key={p.id} type="button" onClick={() => onOpenProject(p)} className={button.soft}>
              {isEs ? "Proyecto" : "Project"}: {p.title}
              <ArrowUpRight size={12} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </li>
  );
}
