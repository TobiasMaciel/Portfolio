"use client";

import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Numbered page section. Every section shares this header: a mono index and
 * label ("02 — Proyectos"), a big tight title that may carry one italic serif
 * word, a short intro, and an optional mono note on how to interact.
 */
export default function Section({
  id,
  index,
  label,
  title,
  intro,
  note,
  aside,
  className = "",
  children,
}: {
  id: string;
  /** Position on the page, shown as "01". */
  index: number;
  /** Short section name shown next to the index. */
  label: string;
  /** Title; wrap one word in <em> for the serif accent. */
  title: React.ReactNode;
  intro?: React.ReactNode;
  /** How to interact with the section ("Hover a tile to inspect it"). */
  note?: string;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`relative scroll-mt-28 ${className}`}
    >
      <SectionHeader id={id} index={index} label={label} title={title} intro={intro} note={note} aside={aside} />
      {children}
    </section>
  );
}

export function SectionHeader({
  id,
  index,
  label,
  title,
  intro,
  note,
  aside,
}: {
  id: string;
  index: number;
  label: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  note?: string;
  aside?: React.ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const reveal = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-10% 0px" },
          transition: { duration: 1, ease, delay },
        };

  return (
    <header className="mb-12 flex flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        <motion.p className="label-mono flex items-center gap-3" {...reveal(0)}>
          <span className="text-ink">{String(index).padStart(2, "0")}</span>
          <span aria-hidden="true" className="h-px w-8 bg-line" />
          {label}
        </motion.p>
        <h2
          id={`${id}-title`}
          className="title-display mt-5 overflow-hidden pb-[0.08em] text-[clamp(2.6rem,5.6vw,5.25rem)]"
        >
          <motion.span
            className="block"
            {...(reduceMotion
              ? {}
              : {
                  initial: { y: "105%" },
                  whileInView: { y: 0 },
                  viewport: { once: true, margin: "-10% 0px" },
                  transition: { duration: 1.2, ease },
                })}
          >
            {title}
          </motion.span>
        </h2>
        {intro && (
          <motion.p
            // Some intros include the current date (years of experience)
            suppressHydrationWarning
            className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-muted"
            {...reveal(0.15)}
          >
            {intro}
          </motion.p>
        )}
      </div>
      {(aside || note) && (
        <motion.div className="flex flex-col items-start gap-4 md:items-end" {...reveal(0.25)}>
          {aside}
          {note && <p className="label-mono max-w-[32ch] md:text-right">{note}</p>}
        </motion.div>
      )}
    </header>
  );
}

export function ArrowIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="transition-transform duration-500 ease-soft group-hover/cta:translate-x-1"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}
