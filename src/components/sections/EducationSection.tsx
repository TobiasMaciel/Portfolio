"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { EducationItem } from "@/types";
import Section from "@/components/ui/Section";

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Editorial list: one row per degree, the years set large on the left, the
 * title large in the middle and the subjects and description underneath.
 */
export default function EducationSection({
  education,
  isEs,
}: {
  education: EducationItem[];
  isEs: boolean;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Section
      id="educacion"
      index={3}
      label={isEs ? "Educación" : "Education"}
      title={
        isEs ? (
          <>
            Dónde <em>aprendí</em>
          </>
        ) : (
          <>
            Where I <em>learned</em>
          </>
        )
      }
    >
      <ol className="border-b border-rule">
        {education.map((item, i) => {
          const [from, to] = item.period.match(/\d{4}/g) ?? [];
          return (
            <motion.li
              key={item.id}
              className="group relative grid grid-cols-1 gap-x-10 gap-y-4 border-t border-rule py-9 md:grid-cols-[200px_minmax(0,1fr)] md:py-12"
              {...(reduceMotion
                ? {}
                : {
                    initial: { opacity: 0, y: 30 },
                    whileInView: { opacity: 1, y: 0 },
                    viewport: { once: true, margin: "-10% 0px" },
                    transition: { duration: 1, ease, delay: i * 0.08 },
                  })}
            >
              {/* Hover wash behind the row. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[-1.5rem] inset-y-0 -z-10 rounded-[22px] bg-surface opacity-0 transition-opacity duration-700 ease-soft group-hover:opacity-100"
              />

              <div className="flex items-baseline gap-3 md:block">
                <p className="label-mono">{String(i + 1).padStart(2, "0")}</p>
                {from ? (
                  <p className="text-[clamp(1.6rem,2.4vw,2.25rem)] font-bold leading-none tracking-[-0.04em] md:mt-3">
                    {from}
                    {to && to !== from && (
                      <span className="text-muted">
                        <span className="mx-1.5 font-serif font-normal italic">→</span>
                        {to}
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="text-lg font-semibold">{item.period}</p>
                )}
              </div>

              <div className="min-w-0">
                <h3 className="title-display text-[clamp(1.75rem,3.4vw,3rem)] leading-[1.02] transition-transform duration-700 ease-soft group-hover:translate-x-2">
                  {item.title}
                </h3>
                <p className="label-mono mt-3">{item.institution}</p>

                {(item.tags.length > 0 || item.description) && (
                  <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                    {item.tags.length > 0 && (
                      <ul>
                        {item.tags.map((tag, t) => (
                          <li
                            key={tag}
                            className="grid grid-cols-[28px_1fr] border-t border-rule py-2 text-[14.5px] text-ink/85 first:border-t-0 first:pt-0"
                          >
                            <span className="label-mono pt-0.5 text-[10px]">
                              {String(t + 1).padStart(2, "0")}
                            </span>
                            {tag}
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.description && (
                      <p className="max-w-[62ch] text-[15px] leading-relaxed text-muted">{item.description}</p>
                    )}
                  </div>
                )}
              </div>
            </motion.li>
          );
        })}
      </ol>
    </Section>
  );
}
