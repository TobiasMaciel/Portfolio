"""
Genera versiones WebP de cada imagen de public/ en los anchos que pide
next/image (ver images.deviceSizes e images.imageSizes en next.config.ts).

El sitio se exporta estático, así que Next no optimiza imágenes: el loader
de src/lib/imageLoader.ts pide public/_img/<ruta>-<ancho>.webp (o -max.webp,
la imagen entera) y este script las crea, junto con src/lib/imageWidths.json,
el ancho original de cada una para no pedir más de lo que existe. Correrlo después de agregar o cambiar imágenes:

    python scripts/optimizar-imagenes.py

Requiere Pillow (pip install pillow). Solo regenera lo que cambió.
"""
import json
from pathlib import Path
from PIL import Image, ImageOps

WIDTHS = [256, 640, 1080, 1920, 2560]  # mantener igual que next.config.ts
ROOT = Path(__file__).resolve().parent.parent / "public"
OUT = ROOT / "_img"
MANIFEST = ROOT.parent / "src" / "lib" / "imageWidths.json"
SOURCES = {".jpg", ".jpeg", ".png", ".webp"}
SKIP = {"_img", "logos", "CV"}


def variants(src: Path, width: int):
    """Los anchos menores al original, más la imagen entera como -max."""
    rel = src.relative_to(ROOT).with_suffix("")
    out = [(w, OUT / f"{rel}-{w}.webp") for w in WIDTHS if w < width]
    return out + [(width, OUT / f"{rel}-max.webp")]


def main():
    made = 0
    widths = {}
    for src in sorted(ROOT.rglob("*")):
        if src.suffix.lower() not in SOURCES or SKIP & set(src.relative_to(ROOT).parts[:1]):
            continue
        im = ImageOps.exif_transpose(Image.open(src))
        widths["/" + src.relative_to(ROOT).as_posix()] = im.width
        targets = variants(src, im.width)
        stamp = src.stat().st_mtime
        if all(t.exists() and t.stat().st_mtime >= stamp for _, t in targets):
            continue
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        # Las capturas y diagramas (PNG) llevan texto: más calidad para que no se empaste.
        quality = 90 if src.suffix.lower() == ".png" else 84
        for w, target in targets:
            target.parent.mkdir(parents=True, exist_ok=True)
            out = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            out.save(target, "WEBP", quality=quality, method=6)
            made += 1
    MANIFEST.write_text(json.dumps(widths, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{made} variantes generadas en {OUT}; {len(widths)} imágenes en {MANIFEST.name}")


if __name__ == "__main__":
    main()
