export interface Project {
  id: string;
  period: string;
  title: string;
  subtitle: string;
  role: string;
  summary: string;
  description: string;
  bullets: string[];
  stack: string[];
  github?: string;
  googleplay?: string;
  appstore?: string;
  /** Live site of the project. */
  demo?: string;
  /** Video presentation, usually on YouTube. */
  video?: string;
  images: string[];
  report?: string;
}

export interface Education {
  id: string;
  period: { es: string; en: string };
  title: { es: string; en: string };
  institution: { es: string; en: string };
  description: { es: string; en: string };
  tags?: { es: string[]; en: string[] };
}

export interface ExperienceHighlight {
  label: string;
  value: string;
}

export interface Experience {
  id: string;
  period: { es: string; en: string };
  company: { es: string; en: string };
  role: { es: string; en: string };
  location?: { es: string; en: string };
  summary?: { es: string; en: string };
  description?: { es: string; en: string };
  bullets: { es: string[]; en: string[] };
  details?: { es: string[]; en: string[] };
  stack: string[];
  recommendationLetter?: string;
  relatedProjectIds?: string[];
  highlights?: { es: ExperienceHighlight[]; en: ExperienceHighlight[] };
}

export interface CompanyLogo {
  src: string;
  /** Single-colour mark: rendered as a mask in the text colour */
  mono?: boolean;
}

export interface ExperienceItem {
  id: string;
  logo?: CompanyLogo;
  /** Derived from the start/end dates, e.g. "Desde abril 2023" */
  period: string;
  /** Time in the role, e.g. "3 años y 7 meses" */
  duration: string;
  company: string;
  role: string;
  location?: string;
  summary?: string;
  description?: string;
  bullets: string[];
  details?: string[];
  stack: string[];
  recommendationLetter?: string;
  relatedProjectIds?: string[];
  highlights?: ExperienceHighlight[];
}

export interface EducationItem {
  id: string;
  period: string;
  title: string;
  institution: string;
  description?: string;
  tags: string[];
}

export interface AchievementItem {
  id: string;
  year: string;
  title: string;
  description: string;
  file?: string;
  photos?: string[];
  /** Official page where the result can be checked. */
  link?: { url: string; label: string };
  isAchievement: boolean;
}
