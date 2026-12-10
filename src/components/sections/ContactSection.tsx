"use client";

import { Fragment, useState } from "react";
import { Download, Eye } from "lucide-react";
import { scrollToId } from "@/components/fx/lenisStore";
import Section from "@/components/ui/Section";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/icons";
import { button } from "@/components/ui/styles";
import type { Language } from "@/context/LanguageContext";
import { cvUrl } from "@/data/content";
import portfolioData from "@/data";

/**
 * Closing section: a giant headline whose letters hop under the pointer, the
 * email set large with a copy button, the other ways to reach me, the résumé,
 * and a spinning seal that opens an email.
 */
export default function ContactSection({
  language,
  onOpenCV,
}: {
  language: Language;
  onOpenCV: () => void;
}) {
  const isEs = language === "es";
  const { contact } = portfolioData;
  const cvFile = cvUrl(language);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${contact.email}`;
    }
  };

  const rows = [
    { label: isEs ? "Teléfono" : "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
    { label: isEs ? "Ubicación" : "Location", value: contact.location[language] },
    { label: "LinkedIn", value: "tobias-alejandro-maciel-meister", href: contact.linkedin, icon: <LinkedInIcon size={14} /> },
    { label: "GitHub", value: "TobiasMaciel", href: contact.github, icon: <GitHubIcon size={14} /> },
  ];

  return (
    <Section
      id="contacto"
      index={6}
      label={isEs ? "Contacto" : "Contact"}
      title={isEs ? "Hablemos" : "Let's talk"}
      intro={
        isEs
          ? "Estoy abierto a nuevas oportunidades, colaboraciones o una charla técnica. El email es la forma más rápida de contactarme."
          : "I'm open to new opportunities, collaborations or a technical chat. Email is the fastest way to reach me."
      }
    >
      <p
        aria-label={isEs ? "Construyamos algo juntos." : "Let's build something together."}
        className="title-display -mt-4 text-[clamp(2.9rem,9.4vw,9.75rem)] leading-[0.92] tracking-[-0.055em]"
      >
        <HopWords text={isEs ? "Construyamos algo" : "Let's build something"} />{" "}
        <em>
          <HopWords text={isEs ? "juntos." : "together."} />
        </em>
      </p>

      <div className="mt-12 grid grid-cols-1 items-end gap-12 md:mt-20 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="label-mono mb-3.5">{isEs ? "Escribime" : "Write to me"}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href={`mailto:${contact.email}`}
              className="contact-mail break-all text-[clamp(1.5rem,3.6vw,3.25rem)] font-semibold leading-[1.1] tracking-[-0.04em]"
            >
              {contact.email}
            </a>
            <button
              type="button"
              onClick={copy}
              className={`label-mono h-9 rounded-full px-4 transition-colors duration-500 ease-soft cursor-pointer ${
                copied ? "bg-ink text-paper" : "text-ink shadow-[inset_0_0_0_1px_var(--line)] hover:bg-ink hover:text-paper"
              }`}
            >
              <span aria-live="polite">{copied ? (isEs ? "Copiado" : "Copied") : isEs ? "Copiar" : "Copy"}</span>
            </button>
          </div>

          <dl className="mt-10 grid max-w-3xl grid-cols-1 sm:grid-cols-2 sm:gap-x-10">
            {rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 border-t border-rule py-3.5 text-[14.5px]">
                <dt className="label-mono pt-0.5">{r.label}</dt>
                <dd className="min-w-0 [overflow-wrap:anywhere]">
                  {r.href ? (
                    <a
                      href={r.href}
                      target={r.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-1.5 underline decoration-line underline-offset-[3px] transition-colors hover:decoration-ink"
                    >
                      <span className="mt-[3px] shrink-0">{r.icon}</span>
                      <span className="min-w-0">{r.value}</span>
                    </a>
                  ) : (
                    r.value
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-10">
            <p className="label-mono mb-3.5">
              {isEs ? "Currículum · experiencia, formación y certificaciones, actualizado en 2026" : "Résumé · experience, education and certifications, updated in 2026"}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={onOpenCV} className={button.primary}>
                <Eye size={16} aria-hidden="true" />
                {isEs ? "Ver CV" : "View résumé"}
              </button>
              <a href={cvFile} download={cvFile.split("/").pop()} className={button.secondary}>
                <Download size={16} aria-hidden="true" />
                {isEs ? "Descargar PDF" : "Download PDF"}
              </a>
            </div>
          </div>
        </div>

        <a
          href={`mailto:${contact.email}`}
          aria-label={isEs ? "Enviar un email" : "Send an email"}
          className="group relative hidden h-40 w-40 place-items-center rounded-full transition-transform duration-700 ease-soft hover:scale-105 lg:grid"
        >
          <svg viewBox="0 0 160 160" className="contact-badge absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <path id="badge-circle" d="M80,80 m-62,0 a62,62 0 1,1 124,0 a62,62 0 1,1 -124,0" />
            </defs>
            <text className="fill-ink font-mono text-[11.5px] uppercase tracking-[0.18em]">
              <textPath href="#badge-circle">
                {isEs ? "Disponible · Tobías Maciel · Escribime · " : "Available · Tobías Maciel · Write to me · "}
              </textPath>
            </text>
          </svg>
          <span className="grid h-16 w-16 place-items-center rounded-full bg-accent text-2xl text-on-accent transition-transform duration-700 ease-soft group-hover:rotate-45">
            ↗
          </span>
        </a>
      </div>

      <footer className="label-mono mt-28 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
        <span>© {new Date().getFullYear()} Tobías Alejandro Maciel Meister</span>
        <span>{isEs ? "Hecho con Next.js y three.js" : "Built with Next.js and three.js"}</span>
        <button type="button" onClick={() => scrollToId("inicio")} className="transition-colors hover:text-ink cursor-pointer">
          {isEs ? "Volver arriba ↑" : "Back to top ↑"}
        </button>
      </footer>
    </Section>
  );
}

/** Splits words into letters that hop when the pointer passes over them. */
function HopWords({ text }: { text: string }) {
  return (
    <span aria-hidden="true">
      {text.split(" ").map((word, w, all) => (
        <Fragment key={w}>
          <span className="inline-block whitespace-nowrap">
          {[...word].map((ch, i) => (
            <span
              key={i}
              className="hop-char inline-block"
              onMouseEnter={(e) => {
                const el = e.currentTarget;
                el.classList.remove("is-hopping");
                void el.offsetWidth;
                el.classList.add("is-hopping");
              }}
            >
              {ch}
            </span>
          ))}
          </span>
          {/* Outside the inline-block, or the space collapses away. */}
          {w < all.length - 1 && " "}
        </Fragment>
      ))}
    </span>
  );
}
