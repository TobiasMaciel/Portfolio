import contact from "@/data/contact.json";

/** Where the site is published, and the pieces every page's metadata reuses. */
export const SITE_ORIGIN = "https://tobiasmaciel.github.io";
/** "/Portfolio" on GitHub Pages, empty in development. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const SITE_URL = `${SITE_ORIGIN}/Portfolio`;

export const SITE_NAME = "Tobías Maciel — Portfolio";
export const PERSON_NAME = "Tobías Alejandro Maciel Meister";
export const SITE_TITLE = `${PERSON_NAME} | Ingeniero en Sistemas y Desarrollador Full Stack`;
export const SITE_DESCRIPTION =
  "Portfolio de Tobías Maciel, Ingeniero en Sistemas de Información en Corrientes, Argentina. Desarrollo productos web y móviles con inteligencia artificial, de punta a punta: Full Stack, IA y DevOps.";

export const PREVIEW = {
  url: `${BASE_PATH}/SocialPreview.png`,
  width: 1200,
  height: 630,
  alt: "Tobías Maciel, Ingeniero en Sistemas, junto a la consola Brick Game de su portfolio",
};

export const SAME_AS = [contact.linkedin, contact.github];
