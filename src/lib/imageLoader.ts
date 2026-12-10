"use client";

import widths from "./imageWidths.json";

/**
 * next/image loader for the static export. Points each request at the WebP
 * variant that scripts/optimizar-imagenes.py made for that width, so a 80 px
 * thumbnail downloads and decodes a 256 px file instead of a 1600 px photo.
 * Images without variants (SVGs, external URLs, new files the script has not
 * seen yet) are served as they are.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
// Keep in step with images.deviceSizes / imageSizes in next.config.ts.
const STEPS = [256, 640, 1080, 1920, 2560];
const known = widths as Record<string, number>;

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  const path = decodeURI(src.startsWith(BASE) ? src.slice(BASE.length) : src);
  const full = known[path];
  if (!full) return src;
  const step = STEPS.find((w) => w >= width) ?? Infinity;
  const name = step >= full ? "max" : String(step);
  const variant = `${BASE}/_img${path.replace(/\.[a-z0-9]+$/i, "")}-${name}.webp`;
  // srcset splits on spaces and commas, so file names must be encoded.
  return encodeURI(variant);
}
