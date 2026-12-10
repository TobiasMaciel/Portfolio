import TechIcon from "./TechIcon";

const tones = {
  neutral: "bg-surface text-muted shadow-hair group-hover:text-ink",
  accent: "bg-accent/8 text-accent shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--accent)_25%,transparent)]",
};

export default function Chip({
  children,
  tone = "neutral",
  icon,
}: {
  children: React.ReactNode;
  tone?: keyof typeof tones;
  /** Technology name whose logo is shown before the text. */
  icon?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-500 ease-soft ${tones[tone]}`}
    >
      {icon && <TechIcon name={icon} size={12} className="opacity-80" />}
      {children}
    </span>
  );
}
