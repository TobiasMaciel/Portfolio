import { ADVANCE, drawSprite, drawText, normalize, textWidth, wrap } from "./pixelFont";

/**
 * The console's screen: a 160x144 canvas that the 3D model uses as a texture.
 * It knows nothing about three.js. The scene calls tick() at a fixed rate and
 * draw() whenever `dirty` is set, then flags the texture for upload.
 *
 * Screens: boot → main menu → (about | projects list → project page), plus
 * main-menu entries that ask the page to scroll to one of its sections.
 */

export const SCREEN_W = 160;
export const SCREEN_H = 144;

export type ConsoleButton =
  | "up"
  | "down"
  | "left"
  | "right"
  | "a"
  | "b"
  | "start"
  | "select"
  | "reset";

export interface ScreenProject {
  title: string;
  role: string;
  period: string;
  summary: string;
  stack: string[];
}

export interface ScreenSection {
  id: string;
  label: string;
}

export interface ScreenData {
  lang: "es" | "en";
  /** Short name drawn big on the boot screen. */
  name: string;
  about: string[];
  sections: ScreenSection[];
  projects: ScreenProject[];
}

export interface ScreenCallbacks {
  /** A on a project's page. */
  onOpenProject?: (index: number) => void;
  /** A on a main-menu entry that points at a page section. */
  onNavigate?: (sectionId: string) => void;
}

type Mode = "boot" | "root" | "about" | "projects" | "detail";

/** Charms on the keychain; each one plays a hidden scene on the screen. */
export type EggKind = "ball" | "clapper" | "code" | "cartridge";
export const EGG_KINDS: EggKind[] = ["ball", "clapper", "code", "cartridge"];
const EGG_FRAMES = 64;

const BALL = [".###.", "#.#.#", "##.##", "#.#.#", ".###."];
// A striped popcorn bucket, drawn at double size.
const POPCORN = [
  "..##.##..",
  ".#######.",
  "##.###.##",
  ".#######.",
  "#########",
  "#.#.#.#.#",
  ".#.#.#.#.",
  ".#.#.#.#.",
  "..#.#.#..",
  "..#####..",
];

// Four shades of a reflective LCD, from the background to full ink.
const C = {
  bg: "#a0a385",
  light: "#8b8e70",
  mid: "#5d604a",
  ink: "#1c2016",
};

const LIST_TOP = 30;
const LIST_STEP = 10;
const LIST_ROWS = 9;
const LIST_X = 12;
const LIST_CHARS = Math.floor((SCREEN_W - LIST_X - 4) / ADVANCE);

const PAGE_TOP = 14;
const PAGE_STEP = 9;
const PAGE_ROWS = 13;
const PAGE_CHARS = 25;

const GROUND = 122;

const CURSOR = ["#...", "##..", "###.", "####", "###.", "##..", "#..."];

const MUSHROOM = ["..bbb..", ".bwbbb.", "bbbbwbb", "bwbbbbb", "...s...", "..sss.."];

const CRITTER = [
  ["..oooo..", ".oooooo.", "ookookoo", "oooooooo", ".oooooo.", ".o....o."],
  ["..oooo..", ".oooooo.", "ookookoo", "oooooooo", ".oooooo.", "..o..o.."],
];

const STARS = [
  [148, 26],
  [140, 62],
  [152, 94],
  [6, 112],
  [118, 40],
];

interface Line {
  text: string;
  color: string;
}

interface ListItem {
  label: string;
}

export class ScreenEngine {
  mode: Mode = "boot";
  frame = 0;
  dirty = true;
  private data: ScreenData = { lang: "es", name: "", about: [], sections: [], projects: [] };
  private cb: ScreenCallbacks = {};
  private rootSel = 0;
  private rootTop = 0;
  private sel = 0;
  private top = 0;
  private selFrame = 0;
  private lines: Line[] = [];
  private scroll = 0;
  private critterX = 30;
  private critterDir = 1;
  private egg: { kind: EggKind; start: number; back: Mode } | null = null;
  private found = new Set<EggKind>();

  setData(data: ScreenData) {
    this.data = data;
    if (this.mode === "detail") this.buildDetail();
    if (this.mode === "about") this.buildAbout();
    this.dirty = true;
  }

  setCallbacks(cb: ScreenCallbacks) {
    this.cb = cb;
    this.dirty = true;
  }

  /** Advance animations by one step. The scene calls this about 12 times a second. */
  tick() {
    this.frame++;
    if (this.egg && this.frame - this.egg.start > EGG_FRAMES) this.endEgg();
    if (!this.egg && this.mode === "boot" && this.frame > 54) this.go("root");
    if (this.frame % 2 === 0) {
      this.critterX += this.critterDir;
      if (this.critterX < 24 || this.critterX > 128) this.critterDir *= -1;
    }
    this.dirty = true;
  }

  /** Plays a charm's hidden scene; any button skips it. */
  easter(kind: EggKind) {
    const back = this.egg ? this.egg.back : this.mode === "boot" ? "root" : this.mode;
    this.egg = { kind, start: this.frame, back };
    this.found.add(kind);
    this.dirty = true;
  }

  /** How many of the hidden scenes have been seen. */
  get secretsFound() {
    return this.found.size;
  }

  private endEgg() {
    if (!this.egg) return;
    const next = this.egg.kind === "cartridge" ? "projects" : this.egg.back;
    this.egg = null;
    this.mode = next;
    this.selFrame = this.frame;
  }

  input(btn: ConsoleButton) {
    this.dirty = true;
    if (this.egg) return this.endEgg();
    if (btn === "reset") {
      this.mode = "boot";
      this.frame = 0;
      return;
    }
    if (this.mode === "boot") return this.go("root");
    if (this.mode === "root") return this.inputRoot(btn);
    if (this.mode === "projects") return this.inputProjects(btn);
    this.inputPage(btn);
  }

  /** Text for screen readers describing what the screen shows right now. */
  describe(): string {
    const es = this.data.lang === "es";
    if (this.egg) {
      const lines = EGG_TEXT[this.egg.kind][es ? "es" : "en"];
      return `${lines.join(" ")} ${es ? "Secretos" : "Secrets"} ${this.found.size}/${EGG_KINDS.length}.`;
    }
    if (this.mode === "boot") return es ? "Encendiendo la consola" : "Console starting";
    if (this.mode === "root") {
      const item = this.rootItems()[this.rootSel];
      return `${es ? "Menú" : "Menu"}: ${item?.label ?? ""}`;
    }
    if (this.mode === "about") return this.data.about.join(" ");
    const p = this.data.projects[this.sel];
    if (!p) return "";
    if (this.mode === "projects")
      return es
        ? `Proyectos. ${this.sel + 1} de ${this.data.projects.length}: ${p.title}`
        : `Projects. ${this.sel + 1} of ${this.data.projects.length}: ${p.title}`;
    return `${p.title}. ${p.role}. ${p.period}. ${p.summary}`;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    if (this.egg) this.drawEgg(ctx);
    else if (this.mode === "boot") this.drawBoot(ctx);
    else if (this.mode === "root") this.drawRoot(ctx);
    else if (this.mode === "projects") this.drawProjects(ctx);
    else this.drawPage(ctx);
    this.dirty = false;
  }

  // ── Navigation ────────────────────────────────────────────────────────

  private go(mode: Mode) {
    this.mode = mode;
    this.selFrame = this.frame;
    this.scroll = 0;
    if (mode === "about") this.buildAbout();
    if (mode === "detail") this.buildDetail();
  }

  /** Main menu: "about", then every page section (projects opens its list). */
  private rootItems(): (ListItem & { action: string })[] {
    const es = this.data.lang === "es";
    return [
      { label: es ? "Sobre mi" : "About me", action: "about" },
      ...this.data.sections.map((s) => ({
        label: s.label,
        action: s.id === "proyectos" ? "projects" : `#${s.id}`,
      })),
    ];
  }

  private inputRoot(btn: ConsoleButton) {
    const items = this.rootItems();
    const n = items.length;
    if (btn === "up") this.rootSel = (this.rootSel - 1 + n) % n;
    else if (btn === "down") this.rootSel = (this.rootSel + 1) % n;
    else if (btn === "a" || btn === "start") {
      const action = items[this.rootSel]?.action;
      if (action === "about") this.go("about");
      else if (action === "projects") this.go("projects");
      else if (action?.startsWith("#")) this.cb.onNavigate?.(action.slice(1));
      return;
    } else return;
    this.selFrame = this.frame;
    this.rootTop = clampTop(this.rootSel, this.rootTop);
  }

  private inputProjects(btn: ConsoleButton) {
    const n = this.data.projects.length;
    if (btn === "up") this.select((this.sel - 1 + n) % n);
    else if (btn === "down") this.select((this.sel + 1) % n);
    else if (btn === "left") this.select(Math.max(0, this.sel - LIST_ROWS));
    else if (btn === "right") this.select(Math.min(n - 1, this.sel + LIST_ROWS));
    else if (btn === "a" || btn === "start") this.go("detail");
    else if (btn === "b") this.go("root");
  }

  /** Scrolling text pages: about and a project's page. */
  private inputPage(btn: ConsoleButton) {
    const maxScroll = Math.max(0, this.lines.length - PAGE_ROWS);
    if (btn === "up") this.scroll = Math.max(0, this.scroll - 1);
    else if (btn === "down") this.scroll = Math.min(maxScroll, this.scroll + 1);
    else if (btn === "left") this.scroll = Math.max(0, this.scroll - PAGE_ROWS);
    else if (btn === "right") this.scroll = Math.min(maxScroll, this.scroll + PAGE_ROWS);
    else if (btn === "b") {
      this.mode = this.mode === "detail" ? "projects" : "root";
      this.selFrame = this.frame;
    } else if (btn === "a" || btn === "start") {
      if (this.mode === "detail" && this.cb.onOpenProject) this.cb.onOpenProject(this.sel);
      else if (this.scroll < maxScroll) this.scroll = Math.min(maxScroll, this.scroll + PAGE_ROWS);
      else if (this.mode === "about") this.go("root");
    }
  }

  private select(i: number) {
    this.sel = i;
    this.selFrame = this.frame;
    this.top = clampTop(this.sel, this.top);
  }

  private buildAbout() {
    const lines: Line[] = [];
    this.data.about.forEach((para, i) => {
      if (i) lines.push({ text: "", color: C.ink });
      wrap(para, PAGE_CHARS).forEach((t) => lines.push({ text: t, color: i === 0 ? C.ink : C.mid }));
    });
    this.lines = lines;
  }

  private buildDetail() {
    const p = this.data.projects[this.sel];
    if (!p) return;
    const lines: Line[] = [];
    const push = (text: string, color: string) =>
      wrap(text, PAGE_CHARS).forEach((t) => lines.push({ text: t, color }));
    push(p.title, C.ink);
    lines.push({ text: "", color: C.ink });
    push(p.role, C.ink);
    push(p.period, C.mid);
    lines.push({ text: "", color: C.ink });
    push(p.summary, C.ink);
    if (p.stack.length) {
      lines.push({ text: "", color: C.ink });
      lines.push({ text: "STACK:", color: C.mid });
      push(p.stack.join(" / "), C.ink);
    }
    this.lines = lines;
    this.scroll = Math.min(this.scroll, Math.max(0, lines.length - PAGE_ROWS));
  }

  // ── Drawing ───────────────────────────────────────────────────────────

  private drawBoot(ctx: CanvasRenderingContext2D) {
    const f = this.frame;
    const word = normalize(this.data.name || "HOLA").slice(0, 8);
    const scale = word.length > 6 ? 2 : 3;
    const y = Math.min(42, -24 + f * 3.4);
    drawText(ctx, word, Math.round((SCREEN_W - textWidth(word, scale)) / 2), Math.round(y), C.ink, scale);
    if (f > 24) centered(ctx, "PORTFOLIO", 78, C.ink);
    if (f > 32) centered(ctx, "© 2026", 96, C.mid);
    if (f > 40 && f % 6 < 4)
      centered(ctx, this.data.lang === "es" ? "PRESIONA A" : "PRESS A", 120, C.ink);
  }

  private drawStars(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = C.light;
    for (const [sx, sy] of STARS) if ((this.frame + sx) % 16 < 10) ctx.fillRect(sx, sy, 1, 1);
  }

  private drawRoot(ctx: CanvasRenderingContext2D) {
    this.drawStars(ctx);
    centered(ctx, "PORTFOLIO", 6, C.ink, 2);
    this.drawList(ctx, this.rootItems(), this.rootSel, this.rootTop, false);
    this.drawGround(ctx);
  }

  private drawProjects(ctx: CanvasRenderingContext2D) {
    this.drawStars(ctx);
    // "11 IN 1", like a multi-game cartridge.
    const parts: [string, string][] = [
      [String(this.data.projects.length), C.ink],
      [" IN ", C.mid],
      ["1", C.ink],
    ];
    let x = Math.round((SCREEN_W - textWidth(parts.map((p) => p[0]).join(""), 2)) / 2);
    for (const [t, color] of parts) {
      drawText(ctx, t, x, 6, color, 2);
      x += t.length * ADVANCE * 2;
    }
    this.drawList(
      ctx,
      this.data.projects.map((p) => ({ label: p.title })),
      this.sel,
      this.top,
      true,
    );
    this.drawGround(ctx);
  }

  private drawList(
    ctx: CanvasRenderingContext2D,
    items: ListItem[],
    sel: number,
    top: number,
    numbered: boolean,
  ) {
    const f = this.frame;
    for (let row = 0; row < LIST_ROWS; row++) {
      const i = top + row;
      const item = items[i];
      if (!item) break;
      const y = LIST_TOP + row * LIST_STEP;
      const selected = i === sel;
      if (selected) {
        ctx.fillStyle = C.ink;
        ctx.fillRect(LIST_X - ADVANCE - 2, y - 1, SCREEN_W - LIST_X - 2, 9);
        drawSprite(ctx, CURSOR, { "#": C.ink }, f % 6 < 3 ? 0 : 1, y);
      }
      const color = selected ? C.bg : C.ink;
      const label = normalize(item.label);
      let textX = LIST_X - ADVANCE;
      let room = LIST_CHARS;
      if (numbered) {
        const num = `${i + 1}.`;
        drawText(ctx, num, LIST_X - (num.length - 2) * ADVANCE, y, color);
        textX = LIST_X + 2 * ADVANCE;
        room = LIST_CHARS - 2;
      }
      let shown = label.slice(0, room);
      if (selected && label.length > room) {
        // Long titles scroll as a marquee after a short pause.
        const span = label.length + 4;
        const o = Math.max(0, Math.floor((f - this.selFrame) / 2) - 6) % span;
        shown = (label + "    " + label).slice(o, o + room);
      }
      drawText(ctx, shown, textX, y, color);
    }
    if (top > 0) drawText(ctx, "+", SCREEN_W - 8, LIST_TOP, C.mid);
    if (top + LIST_ROWS < items.length)
      drawText(ctx, "+", SCREEN_W - 8, LIST_TOP + (LIST_ROWS - 1) * LIST_STEP, C.mid);
  }

  private drawGround(ctx: CanvasRenderingContext2D) {
    const f = this.frame;
    ctx.fillStyle = C.light;
    ctx.fillRect(0, GROUND, SCREEN_W, SCREEN_H - GROUND);
    for (let x = 0; x < SCREEN_W; x++) {
      // Saw-tooth blades along the top edge.
      ctx.fillStyle = C.ink;
      if (x % 4 === 0) ctx.fillRect(x, GROUND - 2, 1, 2);
      if (x % 4 === 1) ctx.fillRect(x, GROUND - 1, 1, 1);
      ctx.fillStyle = C.mid;
      if ((x + 2) % 6 === 0) ctx.fillRect(x, GROUND + 3, 1, 2);
      if ((x + 5) % 7 === 0) ctx.fillRect(x, GROUND + 7, 1, 2);
    }
    ctx.fillStyle = C.mid;
    ctx.fillRect(0, SCREEN_H - 8, SCREEN_W, 8);
    ctx.fillStyle = C.ink;
    for (let x = 1; x < SCREEN_W; x += 5) ctx.fillRect(x, SCREEN_H - 5 + (x % 3), 2, 1);

    // Plants with bulbs that sway.
    for (const [px, ph] of [
      [44, 10],
      [102, 14],
      [128, 8],
    ] as const) {
      const sway = Math.round(Math.sin((f + px) / 5));
      ctx.fillStyle = C.mid;
      ctx.fillRect(px, GROUND - ph, 1, ph);
      ctx.fillStyle = C.ink;
      ctx.fillRect(px - 1 + sway, GROUND - ph - 3, 3, 3);
    }
    drawSprite(ctx, MUSHROOM, { b: C.ink, w: C.bg, s: C.mid }, 14, GROUND - 6);
    drawSprite(ctx, MUSHROOM, { b: C.mid, w: C.bg, s: C.ink }, 112, GROUND - 6);

    const step = f % 4 < 2 ? 0 : 1;
    drawSprite(
      ctx,
      CRITTER[step],
      { o: C.ink, k: C.bg },
      this.critterX,
      GROUND - 6 - step,
      this.critterDir < 0,
    );
  }

  /** The charm scenes. Each lasts about five seconds. */
  private drawEgg(ctx: CanvasRenderingContext2D) {
    const egg = this.egg!;
    const f = this.frame - egg.start;
    const text = EGG_TEXT[egg.kind][this.data.lang];
    const es = this.data.lang === "es";

    if (egg.kind === "ball") {
      // A shot into the net, then the shout.
      const goalX = 122;
      ctx.fillStyle = C.mid;
      ctx.fillRect(0, 104, SCREEN_W, 1);
      ctx.fillStyle = C.ink;
      ctx.fillRect(goalX, 62, 2, 42);
      ctx.fillRect(goalX, 62, 30, 2);
      const shake = f > 16 && f < 26 ? (f % 2 ? 1 : -1) : 0;
      ctx.fillStyle = C.light;
      for (let x = goalX + 4; x < goalX + 30; x += 4) ctx.fillRect(x + shake, 64, 1, 40);
      for (let y = 66; y < 104; y += 4) ctx.fillRect(goalX + 2, y, 28, 1);
      const t = Math.min(1, f / 16);
      const bx = 14 + t * (goalX + 8 - 14);
      const by = 94 - Math.sin(t * Math.PI) * 50;
      drawSprite(ctx, BALL, { "#": C.ink }, Math.round(bx), Math.round(by), false, 2);
      if (f > 16) {
        if (f % 6 < 4) centered(ctx, text[0], 18, C.ink, 3);
        centered(ctx, text[1], 112, C.mid);
        centered(ctx, text[2], 122, C.mid);
      }
    } else if (egg.kind === "clapper") {
      // Film strip edges with moving sprocket holes.
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, SCREEN_W, 12);
      ctx.fillRect(0, SCREEN_H - 12, SCREEN_W, 12);
      ctx.fillStyle = C.bg;
      for (let x = -(f * 2) % 12; x < SCREEN_W; x += 12) {
        ctx.fillRect(x + 3, 4, 6, 4);
        ctx.fillRect(x + 3, SCREEN_H - 8, 6, 4);
      }
      if (f < 18) {
        // The clapperboard snapping shut.
        const open = f < 10 ? 8 : 0;
        ctx.fillStyle = C.ink;
        ctx.fillRect(40, 46, 80, 50);
        ctx.fillStyle = C.bg;
        ctx.fillRect(42, 58, 76, 36);
        drawText(ctx, es ? "ESCENA 1" : "SCENE 1", 46, 64, C.ink);
        drawText(ctx, es ? "TOMA 1" : "TAKE 1", 46, 78, C.ink);
        // The striped arm: an ink bar with light diagonal stripes, raised
        // while open and dropped onto the board when it claps.
        const top = 36 - open;
        ctx.fillStyle = C.ink;
        ctx.fillRect(40, top, 80, 9);
        ctx.fillStyle = C.bg;
        for (let r = 1; r < 8; r++) {
          for (let sx = 40 - 8; sx < 120; sx += 16) {
            const x0 = Math.max(41, sx + (8 - r));
            const x1 = Math.min(119, sx + (8 - r) + 7);
            if (x1 > x0) ctx.fillRect(x0, top + r, x1 - x0, 1);
          }
        }
      } else {
        if (f % 6 < 4) centered(ctx, text[0], 34, C.ink, 3);
        drawSprite(ctx, POPCORN, { "#": C.ink }, 71, 62, false, 2);
        centered(ctx, text[1], 90, C.mid);
        centered(ctx, text[2], 102, C.mid);
      }
    } else if (egg.kind === "code") {
      // A terminal typing a few lines.
      let chars = f * 2;
      text.forEach((line, i) => {
        const shown = line.slice(0, Math.max(0, chars));
        chars -= line.length + 3;
        drawText(ctx, shown, 6, 14 + i * 14, i === 0 ? C.mid : C.ink);
        if (chars < 0 && chars > -line.length - 3 && f % 6 < 3)
          ctx.fillRect(6 + shown.length * ADVANCE, 14 + i * 14, 5, 7);
      });
      if (chars >= 0 && f % 6 < 3) {
        ctx.fillStyle = C.ink;
        ctx.fillRect(6, 14 + text.length * 14, 5, 7);
      }
    } else {
      // Cartridge: a title card, then the projects list.
      ctx.fillStyle = C.ink;
      // Wide enough for "NUEVO JUEGO" at double size (132 px).
      ctx.fillRect(6, 26, 148, 70);
      ctx.fillStyle = C.bg;
      ctx.fillRect(9, 29, 142, 64);
      centered(ctx, text[0], 40, C.ink, 2);
      if (f > 12) centered(ctx, text[1], 66, C.mid);
      if (f > 20 && f % 6 < 4) centered(ctx, text[2], 78, C.ink);
    }

    const found = `${es ? "SECRETOS" : "SECRETS"} ${this.found.size}/${EGG_KINDS.length}`;
    if (egg.kind !== "clapper") {
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, SCREEN_H - 11, SCREEN_W, 11);
      drawText(ctx, found, 3, SCREEN_H - 9, C.bg);
      drawText(ctx, "B", SCREEN_W - 9, SCREEN_H - 9, C.bg);
    } else {
      drawText(ctx, found, 3, SCREEN_H - 22, C.mid);
    }
  }

  /** About and a project's page: scrolling lines, a scroll bar and a footer. */
  private drawPage(ctx: CanvasRenderingContext2D) {
    const es = this.data.lang === "es";
    const detail = this.mode === "detail";
    const n = this.data.projects.length;
    const header = detail
      ? `${String(this.sel + 1).padStart(2, "0")}/${String(n).padStart(2, "0")}`
      : es
        ? "SOBRE MI"
        : "ABOUT ME";
    drawText(ctx, header, 3, 3, C.mid);
    drawText(ctx, this.data.lang.toUpperCase(), SCREEN_W - 3 - textWidth("ES"), 3, C.mid);

    for (let row = 0; row < PAGE_ROWS; row++) {
      const line = this.lines[this.scroll + row];
      if (!line) break;
      drawText(ctx, line.text, 3, PAGE_TOP + row * PAGE_STEP, line.color);
    }

    const maxScroll = Math.max(0, this.lines.length - PAGE_ROWS);
    if (maxScroll > 0) {
      const trackH = PAGE_ROWS * PAGE_STEP;
      const thumbH = Math.max(6, Math.round((trackH * PAGE_ROWS) / this.lines.length));
      const thumbY = PAGE_TOP + Math.round(((trackH - thumbH) * this.scroll) / maxScroll);
      ctx.fillStyle = C.light;
      ctx.fillRect(SCREEN_W - 2, PAGE_TOP, 1, trackH);
      ctx.fillStyle = C.ink;
      ctx.fillRect(SCREEN_W - 2, thumbY, 1, thumbH);
    }

    ctx.fillStyle = C.ink;
    ctx.fillRect(0, SCREEN_H - 11, SCREEN_W, 11);
    drawText(ctx, es ? "B:VOLVER" : "B:BACK", 3, SCREEN_H - 9, C.bg);
    let action = "";
    if (detail && this.cb.onOpenProject) action = es ? "A:ABRIR" : "A:OPEN";
    else if (this.scroll < maxScroll) action = es ? "A:MAS" : "A:MORE";
    if (action) drawText(ctx, action, SCREEN_W - 3 - textWidth(action), SCREEN_H - 9, C.bg);
  }
}

const EGG_TEXT: Record<EggKind, { es: string[]; en: string[] }> = {
  ball: { es: ["GOOOL!", "FUTBOL TODA", "LA SEMANA"], en: ["GOAL!", "FOOTBALL ALL", "WEEK LONG"] },
  clapper: { es: ["ACCION!", "FANATICO", "DEL CINE"], en: ["ACTION!", "MOVIE", "BUFF"] },
  code: { es: ["> NPM RUN DEV", "HOLA, MUNDO!", "PROGRAMAR ES", "MI JUEGO FAVORITO"], en: ["> NPM RUN DEV", "HELLO, WORLD!", "CODING IS MY", "FAVOURITE GAME"] },
  cartridge: { es: ["NUEVO JUEGO", "JUGADOR 1", "LISTO"], en: ["NEW GAME", "PLAYER 1", "READY"] },
};

function clampTop(sel: number, top: number) {
  if (sel < top) return sel;
  if (sel >= top + LIST_ROWS) return sel - LIST_ROWS + 1;
  return top;
}

function centered(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  color: string,
  scale = 1,
) {
  drawText(ctx, text, Math.round((SCREEN_W - textWidth(text, scale)) / 2), y, color, scale);
}
