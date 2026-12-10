import type { Metadata, Viewport } from "next";
import { Inter_Tight, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
import {
  PERSON_NAME,
  PREVIEW,
  SAME_AS,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";
import "./globals.css";

const sans = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
});

// Only for a word or two of emphasis inside titles.
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

// Labels, dates, counters and captions.
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: SITE_TITLE, template: `%s | ${PERSON_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: PERSON_NAME, url: SITE_URL }],
  creator: PERSON_NAME,
  keywords: [
    "Tobías Maciel",
    PERSON_NAME,
    "Ingeniero en Sistemas",
    "Desarrollador Full Stack",
    "Desarrollador de IA",
    "DevOps",
    "Next.js",
    "React",
    "Corrientes",
    "Argentina",
    "Portfolio",
  ],
  alternates: { canonical: `${SITE_URL}/` },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  openGraph: {
    type: "profile",
    locale: "es_AR",
    alternateLocale: ["en_US"],
    url: `${SITE_URL}/`,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    firstName: "Tobías",
    lastName: "Maciel Meister",
    images: [PREVIEW],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: PREVIEW.url, alt: PREVIEW.alt }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f1ec" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
  colorScheme: "light dark",
};

// Structured data so search engines know who the site is about.
const personLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: PERSON_NAME,
  alternateName: "Tobías Maciel",
  jobTitle: "Ingeniero en Sistemas · Desarrollador Full Stack",
  url: `${SITE_URL}/`,
  image: `${SITE_ORIGIN}${PREVIEW.url}`,
  address: { "@type": "PostalAddress", addressLocality: "Corrientes", addressCountry: "AR" },
  sameAs: SAME_AS,
  knowsAbout: ["Desarrollo Full Stack", "Inteligencia artificial", "DevOps", "Next.js", "React"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // next-themes requiere suppressHydrationWarning en el html
  return (
    <html
      lang="es"
      className={`${sans.variable} ${serif.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd).replace(/</g, "\\u003c") }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
