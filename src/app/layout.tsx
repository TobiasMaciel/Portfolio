import type { Metadata } from "next";
import { Inter_Tight, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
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
  metadataBase: new URL("https://tobiasmaciel.github.io"),
  title: "Tobías Alejandro Maciel Meister | Portfolio",
  description: "Desarrollador Full-Stack & DevOps",
  openGraph: {
    title: "Tobías Alejandro Maciel Meister | Portfolio",
    description: "Desarrollador Full-Stack & DevOps",
    url: "https://tobiasmaciel.github.io/Portfolio",
    siteName: "Tobías Maciel Portfolio",
    images: [
      {
        url: "/Portfolio/SocialPreview.png",
        width: 1200,
        height: 630,
        alt: "Tobías Alejandro Maciel Meister | Portfolio Preview",
      },
    ],
    locale: "es_AR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tobías Alejandro Maciel Meister | Portfolio",
    description: "Desarrollador Full-Stack & DevOps",
    images: ["/Portfolio/SocialPreview.png"],
  },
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
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
