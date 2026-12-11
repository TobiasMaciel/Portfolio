"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, Eye } from "lucide-react";
import type { AchievementItem } from "@/types";
import Lightbox from "@/components/Lightbox";
import { SectionHeader } from "@/components/ui/Section";
import { button } from "@/components/ui/styles";

/**
 * The section pins to the screen and scrolling moves the cards sideways, each
 * with its result set in a huge number. Phones and reduced motion get a
 * native swipeable row instead.
 */
export default function AchievementsSection({
  achievements,
  isEs,
  onOpenDocument,
}: {
  achievements: AchievementItem[];
  isEs: boolean;
  onOpenDocument: (doc: { url: string; title: string; subtitle: string }) => void;
}) {
  const [lightbox, setLightbox] = useState<{ images: string[]; index: number } | null>(null);
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const [distance, setDistance] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [current, setCurrent] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      setPinned(desktop);
      if (!track || !desktop) return setDistance(0);
      setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [achievements.length]);

  const pin = pinned && !reduceMotion;
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, (v) => -v * distance);
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setCurrent(Math.min(achievements.length - 1, Math.round(v * (achievements.length - 1)))),
  );

  const header = (
    <SectionHeader
      id="logros"
      index={5}
      label={isEs ? "Logros" : "Achievements"}
      title={
        isEs ? (
          <>
            La prueba, <em>en números</em>
          </>
        ) : (
          <>
            Proof, <em>in numbers</em>
          </>
        )
      }
      aside={
        <div className="label-mono flex w-[min(280px,60vw)] flex-col gap-2.5">
          <span className="flex justify-between">
            <span>{isEs ? (pin ? "Scrolleá →" : "Deslizá →") : pin ? "Scroll →" : "Swipe →"}</span>
            <span>
              {String(current + 1).padStart(2, "0")} / {String(achievements.length).padStart(2, "0")}
            </span>
          </span>
          {pin && (
            <i className="block h-0.5 overflow-hidden bg-line/40">
              <motion.b className="block h-full origin-left bg-ink" style={{ scaleX: scrollYProgress }} />
            </i>
          )}
        </div>
      }
    />
  );

  const cards = achievements.map((a, i) => (
    <Card
      key={a.id}
      a={a}
      i={i}
      total={achievements.length}
      active={pin ? i === current : false}
      isEs={isEs}
      onPhotos={(images) => setLightbox({ images, index: 0 })}
      onDocument={onOpenDocument}
    />
  ));

  return (
    <section
      ref={sectionRef}
      id="logros"
      aria-labelledby="logros-title"
      className={`relative scroll-mt-28 ${pin ? "lg:mx-[calc(50%-50vw)]" : ""}`}
      style={pin ? { height: `calc(100svh + ${distance}px)` } : undefined}
    >
      {pin ? (
        <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-clip pt-16">
          <div className="mx-auto w-full max-w-[1440px] px-16 xl:px-20">{header}</div>
          <motion.ul ref={trackRef} style={{ x }} className="flex w-max items-center gap-5 py-6 pl-[calc(max(0px,(100vw-1440px)/2)+4rem)] pr-16 xl:pl-[calc(max(0px,(100vw-1440px)/2)+5rem)] xl:pr-20">
            {cards}
          </motion.ul>
        </div>
      ) : (
        <>
          {header}
          <ul
            ref={trackRef}
            className="-mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-6 sm:-mx-10 sm:px-10 lg:mx-0 lg:px-16"
          >
            {cards}
          </ul>
        </>
      )}

      {/* Portal so the fixed overlay is never trapped inside a transformed parent. */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {lightbox && (
              <Lightbox
                key="lightbox"
                images={lightbox.images}
                startIndex={lightbox.index}
                onClose={() => setLightbox(null)}
                isEs={isEs}
              />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </section>
  );
}

function Card({
  a,
  i,
  total,
  active,
  isEs,
  onPhotos,
  onDocument,
}: {
  a: AchievementItem;
  i: number;
  total: number;
  active: boolean;
  isEs: boolean;
  onPhotos: (images: string[]) => void;
  onDocument: (doc: { url: string; title: string; subtitle: string }) => void;
}) {
  const kind = a.isAchievement ? (isEs ? "Logro" : "Achievement") : isEs ? "Certificación" : "Certification";
  const big = headline(a);
  const photo = a.photos?.[0];

  return (
    <li
      className={`flex min-h-[clamp(300px,44svh,380px)] w-[min(86vw,520px)] shrink-0 snap-center flex-col justify-between rounded-[28px] bg-surface p-6 shadow-hair transition-all duration-700 ease-soft lg:h-[clamp(300px,44svh,380px)] lg:w-[clamp(380px,38vw,540px)] ${
        active ? "-translate-y-3 shadow-lift" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        {photo ? (
          <button
            type="button"
            onClick={() => onPhotos(a.photos!)}
            aria-label={`${isEs ? "Ver fotos de" : "View photos of"} ${a.title}`}
            className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[18px] shadow-hair cursor-pointer"
          >
            <Image src={photo} alt="" fill sizes="80px" className="object-cover transition-transform duration-700 ease-soft hover:scale-110" />
          </button>
        ) : (
          <span className="label-mono rounded-full bg-paper px-3 py-1.5 shadow-hair">{kind}</span>
        )}
        <span className="font-mono text-xs text-muted">
          {String(i + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
      </div>

      <div className="flex items-end justify-between gap-5">
        <div className="min-w-0 max-w-[62%]">
          <h3 className="text-lg font-bold leading-tight tracking-[-0.03em]">{a.title}</h3>
          <p className="label-mono mt-1.5">
            {kind} · {a.year}
          </p>
          <p className="mt-2.5 text-[13px] leading-relaxed text-muted">{a.description}</p>
          {(a.photos || a.file) && (
            <button
              type="button"
              onClick={() =>
                a.photos ? onPhotos(a.photos) : onDocument({ url: a.file!, title: kind, subtitle: a.title })
              }
              className={`${button.soft} mt-4`}
            >
              <Eye size={14} aria-hidden="true" />
              {isEs ? `Ver ${kind.toLowerCase()}` : `View ${kind.toLowerCase()}`}
            </button>
          )}
          {a.link && (
            <a
              href={a.link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${button.soft} ml-2 mt-4`}
            >
              {a.link.label}
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
        <p
          aria-hidden="true"
          className={`shrink-0 ${big.sup ? "text-[clamp(64px,8vw,112px)]" : "text-[clamp(44px,5vw,72px)]"} font-bold leading-[0.8] tracking-[-0.06em] transition-colors duration-700 ease-soft ${
            active ? "text-accent" : "text-ink"
          }`}
        >
          {big.n}
          {big.sup && <sup className="ml-0.5 align-top text-[0.32em] tracking-normal">{big.sup}</sup>}
        </p>
      </div>
    </li>
  );
}

/** The big figure on a card: the place won ("1°") or, failing that, the full year. */
function headline(a: AchievementItem): { n: string; sup: string } {
  const m = a.title.match(/(\d+)\s*(?:\.?\s*(?:er|ro|do|º|°)|st|nd|rd|th)\b/i);
  if (m) return { n: m[1], sup: "°" };
  return { n: a.year, sup: "" };
}
