// Shared class strings for interactive elements. Pills with a hairline
// outline, one easing curve, and colour reserved for the primary action.

const base =
  "inline-flex items-center justify-center gap-2.5 rounded-full text-sm font-semibold transition-all duration-500 ease-soft active:scale-[0.98] cursor-pointer";

export const button = {
  primary: `${base} h-12 bg-accent px-6 text-on-accent hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_var(--brand)]`,
  secondary: `${base} h-12 bg-surface px-6 text-ink shadow-hair hover:bg-ink hover:text-paper`,
  soft: `${base} h-9 bg-surface px-4 text-xs text-ink shadow-hair hover:bg-accent hover:text-on-accent`,
  text: "group/cta inline-flex items-center gap-2 text-sm font-semibold text-accent transition-all duration-500 ease-soft hover:gap-3 cursor-pointer",
  icon: "inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink/80 shadow-hair transition-all duration-500 ease-soft hover:bg-ink hover:text-paper cursor-pointer",
  ghost:
    "inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition-all duration-300 hover:bg-ink/5 hover:text-ink cursor-pointer",
};

/** Card surface: white-ish paper with a hairline, lifted on hover. */
export const card =
  "group relative rounded-[26px] bg-surface shadow-hair transition-all duration-700 ease-soft hover:shadow-lift";
