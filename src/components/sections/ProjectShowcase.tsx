"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import type { Project } from "@/types";
import StackList from "@/components/ui/StackList";
import { GitHubIcon } from "@/components/ui/icons";
import { button } from "@/components/ui/styles";
import { isPdf } from "@/components/ui/useSwipe";
import { ArrowIcon } from "@/components/ui/Section";

type Layout = "banner" | "browser" | "phones" | "cinema";

/** How each featured project is shown, picked to suit its screenshots. */
const LAYOUTS: Record<string, Layout> = {
  muro: "browser",
  sunline: "cinema",
  checkpnt: "phones",
  dosel: "browser",
  datebox: "banner",
  elepad: "phones",
  cubesat: "cinema",
  sgi: "browser",
  "ai-sales-agent": "phones",
  tup: "browser",
};

/** Projects whose phone screenshots already come inside a device frame. */
const FRAMED = new Set(["datebox"]);

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * The featured projects again, one at a time and in more depth, each in a
 * format that fits it: a banner with phones, a browser window, a fan of
 * phones on a dark plate or a full-bleed photo.
 */
export default function ProjectShowcase({
  projects,
  isEs,
  onOpenProject,
}: {
  projects: Project[];
  isEs: boolean;
  onOpenProject: (project: Project) => void;
}) {
  return (
    <div className="mt-20 lg:mt-28">
      <div className="flex items-center gap-4">
        <span className="label-mono">{isEs ? "Uno por uno" : "One by one"}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-rule" />
        <span className="label-mono">{String(projects.length).padStart(2, "0")}</span>
      </div>
      <ol className="mt-10 flex flex-col gap-16 lg:mt-14 lg:gap-24">
        {projects.map((p, i) => {
          const props = { project: p, index: i, isEs, onOpen: () => onOpenProject(p) };
          const layout = LAYOUTS[p.id] ?? "browser";
          return (
            <li key={p.id}>
              <Reveal>
                {layout === "banner" && <BannerChapter {...props} />}
                {layout === "browser" && <BrowserChapter {...props} flip={i % 2 === 1} />}
                {layout === "phones" && <PhonesChapter {...props} flip={i % 2 === 1} />}
                {layout === "cinema" && <CinemaChapter {...props} />}
              </Reveal>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

type ChapterProps = {
  project: Project;
  index: number;
  isEs: boolean;
  onOpen: () => void;
};

function Reveal({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 48 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -15% 0px" }}
      transition={{ duration: 0.9, ease }}
    >
      {children}
    </motion.div>
  );
}

const pictures = (p: Project) => p.images.filter((img) => !isPdf(img));

/** Number, period, title, role, the long description, three highlights and the stack. */
function Story({
  project: p,
  index,
  isEs,
  onOpen,
  dark = false,
}: ChapterProps & { dark?: boolean }) {
  const shots = pictures(p).length;
  const facts = [
    p.period,
    `${p.stack.length} ${isEs ? "tecnologías" : "technologies"}`,
    shots > 0 && `${shots} ${isEs ? (shots === 1 ? "captura" : "capturas") : shots === 1 ? "screenshot" : "screenshots"}`,
  ].filter(Boolean);

  return (
    <div className={dark ? "text-paper" : "text-ink"}>
      <p className="flex items-baseline gap-4">
        <span className="title-display text-3xl leading-none text-accent lg:text-4xl">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className={`label-mono ${dark ? "text-paper/60" : ""}`}>{p.subtitle}</span>
      </p>
      <h3 className="title-display mt-4 text-[clamp(1.75rem,2.8vw,2.5rem)] leading-[1]">
        {p.title}
      </h3>
      <p className="mt-2 text-sm font-semibold text-accent">{p.role}</p>
      <ul className={`label-mono mt-3 flex flex-wrap gap-x-5 gap-y-1.5 ${dark ? "text-paper/60" : ""}`}>
        {facts.map((f) => (
          <li key={String(f)} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-current" />
            {f}
          </li>
        ))}
      </ul>
      <p className={`mt-4 line-clamp-4 max-w-[60ch] text-[14.5px] leading-relaxed ${dark ? "text-paper/80" : "text-ink/75"}`}>
        {p.description}
      </p>
      {p.bullets.length > 0 && (
        <ol className="mt-5 flex max-w-[60ch] flex-col gap-2">
          {p.bullets.slice(0, 2).map((b, i) => (
            <li
              key={b}
              className={`grid grid-cols-[1.75rem_1fr] gap-2 border-t pt-2 text-[13.5px] leading-relaxed ${
                dark ? "border-paper/15 text-paper/80" : "border-rule text-ink/75"
              }`}
            >
              <span className="font-mono text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
              <span>{b}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-5">
        <StackList items={p.stack} limit={6} isEs={isEs} />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={onOpen} className={button.primary}>
          {isEs ? "Ver proyecto completo" : "View full project"}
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
          <a href={p.googleplay} target="_blank" rel="noopener noreferrer" className={button.secondary}>
            Google Play
          </a>
        )}
      </div>
    </div>
  );
}

/** A clickable picture that opens the case study. */
function Shot({
  src,
  alt,
  onOpen,
  sizes,
  className = "",
  fit = "cover",
}: {
  src: string;
  alt: string;
  onOpen: () => void;
  sizes: string;
  className?: string;
  fit?: "cover" | "contain";
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={alt}
      className={`group/shot relative block w-full overflow-hidden cursor-zoom-in ${className}`}
    >
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        draggable={false}
        className={`${fit === "cover" ? "object-cover object-top" : "object-contain"} transition-transform duration-[1200ms] ease-soft group-hover/shot:scale-[1.03]`}
      />
    </button>
  );
}

function Phone({
  src,
  alt,
  onOpen,
  framed = false,
  className = "",
}: {
  src: string;
  alt: string;
  onOpen: () => void;
  /** The screenshot already shows a device: show it as is. */
  framed?: boolean;
  className?: string;
}) {
  if (framed)
    return (
      <div className={className}>
        <Shot
          src={src}
          alt={alt}
          onOpen={onOpen}
          sizes="(min-width: 1024px) 18vw, 40vw"
          className="aspect-[9/16] rounded-[20px] bg-black shadow-[0_30px_60px_-24px_rgba(0,0,0,0.45)]"
        />
      </div>
    );
  return (
    <div className={`rounded-[30px] bg-[#111] p-[7px] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.45)] ${className}`}>
      <Shot
        src={src}
        alt={alt}
        onOpen={onOpen}
        sizes="(min-width: 1024px) 18vw, 40vw"
        className="aspect-[9/19] rounded-[23px] bg-surface"
      />
    </div>
  );
}

function Browser({
  src,
  alt,
  onOpen,
  className = "",
}: {
  src: string;
  alt: string;
  onOpen: () => void;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-[14px] bg-surface shadow-lift ${className}`}>
      <div className="flex h-8 items-center gap-1.5 border-b border-rule px-3.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#e5483f]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#f2b632]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#3aa65f]" />
      </div>
      <Shot
        src={src}
        alt={alt}
        onOpen={onOpen}
        sizes="(min-width: 1024px) 55vw, 92vw"
        className="aspect-[16/8.5] bg-paper"
      />
    </div>
  );
}

const shotAlt = (p: Project, n: number, isEs: boolean) =>
  `${p.title}, ${isEs ? "imagen" : "image"} ${n}. ${isEs ? "Abrir el proyecto" : "Open the project"}`;

/** The story beside a banner with three staggered phones under it. */
function BannerChapter(props: ChapterProps) {
  const { project: p, isEs, onOpen } = props;
  const [banner, ...rest] = pictures(p);
  const phones = rest.slice(0, 3);
  return (
    <article className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-5">
        <Story {...props} />
      </div>
      <div className="lg:col-span-7">
        {banner && (
          <Shot
            src={banner}
            alt={shotAlt(p, 1, isEs)}
            onOpen={onOpen}
            sizes="(min-width: 1024px) 50vw, 92vw"
            className="aspect-[1024/500] rounded-[22px] bg-surface shadow-lift"
          />
        )}
        {phones.length > 0 && (
          <div className="mx-auto mt-5 grid max-w-[380px] grid-cols-3 items-start gap-3 sm:gap-4">
            {phones.map((src, i) => (
              <Phone
                key={src}
                src={src}
                alt={shotAlt(p, i + 2, isEs)}
                onOpen={onOpen}
                framed={FRAMED.has(p.id)}
                className={i === 1 ? "mt-5" : ""}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/** A browser window with a second screen peeking behind it, story on the side. */
function BrowserChapter(props: ChapterProps & { flip: boolean }) {
  const { project: p, isEs, onOpen, flip } = props;
  const [main, second, ...rest] = pictures(p);
  const strip = rest.slice(0, 4);
  return (
    <article className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
      <div className={`relative lg:col-span-7 ${flip ? "lg:order-2" : ""}`}>
        {second && (
          <Browser
            src={second}
            alt={shotAlt(p, 2, isEs)}
            onOpen={onOpen}
            className={`absolute -top-8 hidden w-[78%] opacity-90 sm:block ${flip ? "-left-6" : "-right-6"}`}
          />
        )}
        {main && (
          <Browser
            src={main}
            alt={shotAlt(p, 1, isEs)}
            onOpen={onOpen}
            className={`relative w-full sm:w-[92%] sm:mt-10 ${flip ? "sm:ml-auto" : ""}`}
          />
        )}
        {strip.length > 0 && (
          <div className="mt-5 grid grid-cols-4 gap-2.5 sm:gap-3">
            {strip.map((src, i) => (
              <Shot
                key={src}
                src={src}
                alt={shotAlt(p, i + 3, isEs)}
                onOpen={onOpen}
                sizes="(min-width: 1024px) 14vw, 24vw"
                className="aspect-[16/10] rounded-[10px] bg-surface shadow-hair"
              />
            ))}
          </div>
        )}
      </div>
      <div className={`lg:col-span-5 ${flip ? "lg:order-1" : ""}`}>
        <Story {...props} />
      </div>
    </article>
  );
}

/** A dark plate with a fan of phones on one side and the story on the other. */
function PhonesChapter(props: ChapterProps & { flip: boolean }) {
  const { project: p, isEs, onOpen, flip } = props;
  // Wide banners stay for the case study: only screens go in the phones.
  const phones = pictures(p)
    .filter((src) => !src.includes("banner"))
    .slice(0, 3);
  const tilt = ["-rotate-[7deg] translate-y-6", "z-10 -mx-6 sm:-mx-8", "rotate-[7deg] translate-y-6"];
  return (
    <article className="overflow-hidden rounded-[30px] bg-ink px-6 py-10 sm:px-10 lg:px-12 lg:py-12">
      <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-12">
        <div
          className={`flex justify-center px-6 pb-8 ${flip ? "lg:order-2" : ""}`}
        >
          {phones.map((src, i) => (
            <Phone
              key={src}
              src={src}
              alt={shotAlt(p, i + 1, isEs)}
              onOpen={onOpen}
              framed={FRAMED.has(p.id)}
              className={`w-[34%] max-w-[170px] shrink-0 ${phones.length === 3 ? tilt[i] : ""}`}
            />
          ))}
        </div>
        <div className={flip ? "lg:order-1" : ""}>
          <Story {...props} dark />
        </div>
      </div>
    </article>
  );
}

/** A full-bleed photo with the title over it, the story and extra frames below. */
function CinemaChapter(props: ChapterProps) {
  const { project: p, index, isEs, onOpen } = props;
  const [hero, ...rest] = pictures(p);
  return (
    <article>
      {hero && (
        <div className="relative overflow-hidden rounded-[26px] bg-ink shadow-lift">
          <Shot
            src={hero}
            alt={shotAlt(p, 1, isEs)}
            onOpen={onOpen}
            sizes="(min-width: 1440px) 1300px, 94vw"
            className="aspect-[4/3] sm:aspect-[21/9]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"
          />
          <p className="pointer-events-none absolute inset-x-6 bottom-6 flex items-end justify-between gap-6 text-white sm:inset-x-10 sm:bottom-9">
            <span className="title-display text-[clamp(2rem,5vw,4rem)] leading-[0.9]">{p.title}</span>
            <span className="title-display hidden text-5xl leading-none opacity-80 sm:block">
              {String(index + 1).padStart(2, "0")}
            </span>
          </p>
        </div>
      )}
      <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <Story {...props} />
        </div>
        {rest.length > 0 && (
          <div className="grid content-center gap-4 lg:col-span-5">
            {rest.slice(0, 1).map((src, i) => (
              <Shot
                key={src}
                src={src}
                alt={shotAlt(p, i + 2, isEs)}
                onOpen={onOpen}
                sizes="(min-width: 1024px) 36vw, 92vw"
                className="aspect-[16/10] rounded-[18px] bg-surface shadow-hair"
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
