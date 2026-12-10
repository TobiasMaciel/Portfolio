"use client";

import { motion, useReducedMotion } from "framer-motion";
import { FileText, Mail, Phone } from "lucide-react";
import ConsoleCanvas from "@/components/console/ConsoleCanvas";
import { scrollToId } from "@/components/fx/lenisStore";
import Tooltip from "@/components/ui/Tooltip";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import { button } from "@/components/ui/styles";
import { useLanguage } from "@/context/LanguageContext";
import portfolioData from "@/data";
import type { ExperienceItem, Project } from "@/types";

const ease = [0.16, 1, 0.3, 1] as const;

const icons: Record<string, React.ReactNode> = {
  email: <Mail size={18} aria-hidden="true" />,
  phone: <Phone size={18} aria-hidden="true" />,
  linkedin: <LinkedInIcon size={18} />,
  github: <GitHubIcon size={18} />,
};

/**
 * Cover: the name as a giant outline, the keychain console hanging in front of
 * it, and the introduction in the corners. The console's screen is a second
 * way into the page (its menu scrolls to each section and opens projects).
 */
export default function Hero({
  projects,
  experiences,
  onOpenCV,
  onOpenProject,
}: {
  projects: Project[];
  experiences: ExperienceItem[];
  onOpenCV: () => void;
  onOpenProject: (p: Project) => void;
}) {
  const { t, isEs, language } = useLanguage();
  const reduceMotion = useReducedMotion();
  const { hero, socialLinks, contact } = portfolioData;
  const roles = hero.role[language].split(" · ");
  const current = experiences[0];

  const nav = [
    { id: "experiencia", label: t("experience") },
    { id: "proyectos", label: t("projects") },
    { id: "educacion", label: t("studies") },
    { id: "habilidades", label: t("skills") },
    { id: "logros", label: t("achievements") },
    { id: "contacto", label: t("contact") },
  ];

  const labels: Record<string, string> = {
    email: "Email",
    phone: isEs ? "Teléfono" : "Phone",
    linkedin: "LinkedIn",
    github: "GitHub",
  };

  const fade = (i: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 1.2, ease, delay: 0.5 + i * 0.08 },
        };

  const line = (i: number) =>
    reduceMotion
      ? {}
      : {
          initial: { y: "105%" },
          animate: { y: 0 },
          transition: { duration: 1.2, ease, delay: 0.25 + i * 0.1 },
        };

  return (
    <header
      id="inicio"
      className="relative isolate flex min-h-[100svh] flex-col overflow-clip"
    >
      {/* The name as a giant outline behind everything. */}
      <p
        aria-hidden="true"
        className="hero-ghost pointer-events-none absolute left-1/2 top-[clamp(96px,17svh,220px)] -z-10 -translate-x-1/2 select-none whitespace-nowrap text-[clamp(84px,19vw,340px)] font-extrabold leading-[0.8] tracking-[-0.05em] text-transparent"
      >
        {hero.name.split(" ")[0]}
      </p>

      {/* Top row: brand and section links. */}
      <motion.nav
        aria-label={isEs ? "Secciones" : "Sections"}
        className="relative z-20 flex items-center justify-between px-6 pt-6 sm:px-10 lg:px-16 lg:pt-8 xl:px-20"
        {...fade(0)}
      >
        <a href="#inicio" className="label-mono text-ink">
          TM <span className="text-muted">— Portfolio {new Date().getFullYear()}</span>
        </a>
        <ul className="hidden items-center gap-6 xl:flex">
          {nav.map((item, i) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId(item.id);
                }}
                className="label-mono transition-colors hover:text-ink"
              >
                <span className="text-ink/40">{String(i + 1).padStart(2, "0")}</span> {item.label}
              </a>
            </li>
          ))}
        </ul>
        {/* Room for the fixed language and theme controls on the right. */}
        <span className="w-28 lg:w-36" aria-hidden="true" />
      </motion.nav>

      {/* Three columns on desktop (intro · keychain · contact), stacked on phones. */}
      <div className="relative flex flex-1 flex-col px-6 pb-10 sm:px-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,36vw)_minmax(0,1fr)] lg:items-end lg:gap-8 lg:px-16 lg:pb-[clamp(32px,8svh,96px)] xl:px-20">
      {/* The keychain hangs in the middle column, full height. */}
      <motion.div
        className="relative -mx-6 h-[62svh] min-h-[420px] max-h-[640px] lg:max-h-none sm:-mx-10 lg:col-start-2 lg:row-start-1 lg:-mx-[9vw] lg:h-full lg:min-h-[540px] lg:self-stretch"
        {...(reduceMotion
          ? {}
          : {
              initial: { opacity: 0, y: 28 },
              animate: { opacity: 1, y: 0 },
              transition: { duration: 1.6, ease },
            })}
      >
        <ConsoleCanvas
          projects={projects}
          onOpenProject={onOpenProject}
          className="absolute inset-0"
          hintClassName="absolute inset-x-0 bottom-1 text-center"
        />
      </motion.div>

      {/* Introduction */}
      <div className="relative z-20 pt-2 lg:col-start-1 lg:row-start-1 lg:max-w-[460px] lg:pt-0">
        <motion.p className="label-mono mb-5" {...fade(0)}>
          <b className="font-medium text-ink">
            {hero.name} {hero.surname}
          </b>{" "}
          · {contact.location[language]}
        </motion.p>
        <h1 className="title-display text-[clamp(2.6rem,4.6vw,5.25rem)]">
          {[isEs ? "Ingeniero" : "Systems", isEs ? "en Sistemas" : "Engineer"].map((text, i) => (
            <span key={text} className="block overflow-hidden pb-[0.06em]">
              <motion.span className="block" {...line(i)}>
                {i === 1 ? (
                  isEs ? (
                    <>
                      en <em>Sistemas</em>
                    </>
                  ) : (
                    <em>Engineer</em>
                  )
                ) : (
                  text
                )}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p className="mt-5 max-w-[38ch] text-[15px] leading-relaxed text-ink/75" {...fade(1)}>
          {roles.slice(1).join(" / ")}. {hero.description[language]}
        </motion.p>
        <motion.div className="mt-7 flex flex-wrap items-center gap-2.5" {...fade(2)}>
          <button type="button" onClick={() => scrollToId("proyectos")} className={button.primary}>
            {isEs ? "Ver proyectos" : "Explore work"}
          </button>
          <button type="button" onClick={() => scrollToId("contacto")} className={button.secondary}>
            {isEs ? "Hablemos" : "Let's talk"}
          </button>
          <button
            type="button"
            onClick={onOpenCV}
            className="label-mono ml-2 inline-flex items-center gap-1.5 text-ink transition-colors hover:text-accent"
          >
            <FileText size={14} aria-hidden="true" />
            {isEs ? "Currículum ↓" : "Résumé ↓"}
          </button>
        </motion.div>
      </div>

      {/* Contact links and current role */}
      <motion.div
        className="relative z-20 flex flex-col gap-5 pt-8 lg:col-start-3 lg:row-start-1 lg:items-end lg:pt-0"
        {...fade(3)}
      >
        <ul className="flex gap-2.5">
          {socialLinks.map((l) => (
            <li key={l.platform}>
              <Tooltip content={labels[l.platform]}>
                <a
                  href={l.href}
                  target={l.target ?? (l.href.startsWith("http") ? "_blank" : undefined)}
                  rel="noopener noreferrer"
                  aria-label={labels[l.platform]}
                  className={button.icon}
                >
                  {icons[l.platform]}
                </a>
              </Tooltip>
            </li>
          ))}
        </ul>
        {current && (
          <p className="label-mono lg:text-right">
            {isEs ? "Hoy" : "Now"} ·{" "}
            <b className="font-medium text-ink">
              {current.role} @ {current.company}
            </b>
          </p>
        )}
        <button
          type="button"
          onClick={() => scrollToId("experiencia")}
          className="label-mono hidden items-center gap-3 transition-colors hover:text-ink lg:inline-flex"
        >
          Scroll
          <span aria-hidden="true" className="relative h-8 w-px overflow-hidden bg-line">
            <span className="hero-drip absolute inset-x-0 top-0 h-3 bg-ink" />
          </span>
        </button>
      </motion.div>
      </div>
    </header>
  );
}
