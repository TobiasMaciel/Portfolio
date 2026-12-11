"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { markConsoleReady } from "@/components/fx/lenisStore";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  SCREEN_H,
  SCREEN_W,
  type ConsoleButton,
  type EggKind,
  type ScreenEngine,
} from "./screenEngine";

export type PressedMap = Partial<Record<ConsoleButton, boolean>>;

export interface ConsoleColors {
  shell: string;
  bezel: string;
  /** D-pad, SELECT, START and RESET. */
  buttons: string;
  /** Accent details, such as the D-pad's dimple. */
  action: string;
  /** The A button (red) and the B button (green), as on classic handhelds. */
  a: string;
  b: string;
  chain: string;
  charm: string;
}

// Soft periwinkle shell, navy controls and cobalt A/B: the site's accent
// carried into the object, on a colour that stands out from the warm paper.
export const DEFAULT_COLORS: ConsoleColors = {
  shell: "#b4c0ee",
  bezel: "#262a3f",
  buttons: "#22263a",
  action: "#2b3fd6",
  a: "#d9443f",
  b: "#2f9b5c",
  chain: "#cfd3dc",
  charm: "#2b3fd6",
};

interface SceneProps {
  engine: ScreenEngine;
  pressed: RefObject<PressedMap>;
  onButton: (b: ConsoleButton) => void;
  reducedMotion: boolean;
  /** Pause rendering while the console is off screen. */
  active?: boolean;
  colors?: ConsoleColors;
  /** A charm on the key ring was clicked. */
  onEgg?: (kind: EggKind) => void;
}

// Body measurements in world units. The front face sits at z = D / 2.
// The face is a squircle (a superellipse): rounder than a rectangle, flatter
// than an oval, so it reads as a pebble-like keychain toy.
const FACE_A = 1.45; // half width of the flat face
const FACE_B = 2.25; // half height of the flat face
const BEVEL = 0.15; // how far the rounded edge bulges past the face
const BEVEL_T = 0.22; // depth of the rounded edge front and back
const SQUIRCLE_N = 6.5; // higher is boxier
const H = 2 * (FACE_B + BEVEL);
const D = 1.05;
const FRONT = D / 2;
const BACK = -D / 2;

// Keychain: the split ring hangs from the pivot (the chain's end) and carries
// the charms; a short bead chain drops from it to the lug on top of the body,
// so the charms dangle well clear of the console.
const RING_R = 0.4;
const RING_Y = -0.36;
const CONNECT = 0.62;
const CHARM_SCALE = 1.45;
const LUG_Y = RING_Y - RING_R - CONNECT;
const BODY_Y = LUG_Y - 0.05 - H / 2;
const TOTAL_H = -BODY_Y + H / 2;
const BEAD = 0.12;

/**
 * The charms, left to right: where each hangs on the ring (degrees), how far it
 * leans out at rest and a small depth offset so neighbours never touch.
 */
const CHARMS: {
  kind: EggKind;
  angle: number;
  splay: number;
  z: number;
  /** Half width and length below the attach point, before CHARM_SCALE. */
  w: number;
  len: number;
}[] = [
  { kind: "clapper", angle: -165, splay: -0.62, z: 0.06, w: 0.19, len: 0.51 },
  { kind: "code", angle: -125, splay: -0.2, z: -0.06, w: 0.15, len: 0.45 },
  { kind: "cartridge", angle: -55, splay: 0.2, z: 0.06, w: 0.17, len: 0.54 },
  { kind: "ball", angle: -15, splay: 0.62, z: -0.06, w: 0.15, len: 0.42 },
];

/** Where each charm hangs from, in the spin group's space. */
const ATTACH = CHARMS.map((c) => {
  const a = (c.angle * Math.PI) / 180;
  return [RING_R * Math.cos(a), RING_Y + RING_R * Math.sin(a)] as const;
});

/** Middle of charm i when it leans at angle a. */
function charmMid(i: number, a: number) {
  const [px, py] = ATTACH[i];
  const l = CHARMS[i].len * CHARM_SCALE * 0.6;
  return [px + l * Math.sin(a), py - l * Math.cos(a)] as const;
}

/**
 * Keeps the charms out of the shell and out of each other. Charms only ever
 * get pushed outward, away from the middle of the ring, so a pass converges.
 * Returns which charms were moved.
 */
function settle(angles: number[]) {
  const moved = angles.map(() => false);
  const out = (i: number) => Math.sign(CHARMS[i].splay) || 1;
  const nudge = (i: number, by: number) => {
    angles[i] += out(i) * by;
    moved[i] = true;
  };
  // Enough passes to always finish: a charm can need over 0.6 rad of push.
  for (let pass = 0; pass < 200; pass++) {
    let clean = true;
    angles.forEach((a, i) => {
      if (hitsShell(i, a)) {
        nudge(i, 0.01);
        clean = false;
      }
    });
    for (let i = 0; i < angles.length - 1; i++) {
      const j = i + 1;
      const [ax, ay] = charmMid(i, angles[i]);
      const [bx, by] = charmMid(j, angles[j]);
      const gap = (CHARMS[i].w + CHARMS[j].w) * CHARM_SCALE * 0.92;
      if (Math.hypot(bx - ax, by - ay) < gap) {
        // Push whichever of the pair is on the outside; the middle pair splits.
        if (out(i) < 0) nudge(i, 0.01);
        if (out(j) > 0) nudge(j, 0.01);
        clean = false;
      }
    }
    if (clean) break;
  }
  return moved;
}

/** Each charm's starting lean: its splay, or as close as the shell and its neighbours let it. */
const START = (() => {
  const a = CHARMS.map((c) => c.splay);
  settle(a);
  return a;
})();

/** Height of the top of the shell's outline at x, or -Infinity past its sides. */
function shellTop(x: number) {
  const A = FACE_A + BEVEL;
  const u = Math.abs(x) / A;
  if (u >= 1) return -Infinity;
  return BODY_Y + (H / 2) * Math.pow(1 - Math.pow(u, SQUIRCLE_N), 1 / SQUIRCLE_N);
}

/** Whether a charm leaning at angle `a` cuts into the shell. */
function hitsShell(i: number, a: number) {
  const c = CHARMS[i];
  const [px, py] = ATTACH[i];
  const w = c.w * CHARM_SCALE;
  const l = c.len * CHARM_SCALE;
  const sin = Math.sin(a);
  const cos = Math.cos(a);
  // The bottom corners and the bottom middle of the charm.
  for (const k of [-1, 0, 1]) {
    const x = px + k * w * cos + l * sin;
    const y = py + k * w * sin - l * cos;
    if (y < shellTop(x) + 0.03) return true;
  }
  return false;
}

const TICK = 1 / 12;
const TAU = Math.PI * 2;

export default function ConsoleScene({ active = true, ...props }: SceneProps) {
  // Nothing is drawn until the shaders are compiled (see Warmup).
  const [ready, setReady] = useState(false);
  return (
    <Canvas
      camera={{ position: [0, 0, 11], fov: 30 }}
      // Sharp on retina screens without paying for 3x phones.
      dpr={[1, 1.75]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      // Frames are drawn only when something moves (see invalidate() calls),
      // and never while the console is off screen.
      frameloop={active && ready ? "demand" : "never"}
      // Vertical swipes keep scrolling the page; horizontal drags spin the console.
      style={{
        touchAction: "pan-y",
        opacity: ready ? 1 : 0,
        transition: "opacity 700ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 6]} intensity={1.3} />
      <directionalLight position={[-4, -2, -5]} intensity={0.4} />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2} position={[0, 4, 5]} scale={[8, 2, 1]} />
        <Lightformer intensity={1} position={[-6, 0, 2]} scale={[6, 4, 1]} />
        <Lightformer intensity={1} position={[6, 1, -2]} scale={[6, 4, 1]} />
        <Lightformer intensity={0.5} position={[0, -2, -7]} scale={[10, 10, 1]} />
      </Environment>
      <Rig {...props} colors={props.colors ?? DEFAULT_COLORS} />
      <Warmup ready={ready} onReady={() => setReady(true)} />
    </Canvas>
  );
}

/**
 * Compiles every shader in the background before the first frame. Drawing
 * right away makes the GPU compile them all at once, which froze the page
 * (scrolling included) for several seconds on the first visit.
 */
function Warmup({ ready, onReady }: { ready: boolean; onReady: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();

  useEffect(() => {
    let cancelled = false;
    gl.compileAsync(scene, camera)
      .catch(() => {})
      .then(() => {
        if (!cancelled) onReady();
      });
    return () => {
      cancelled = true;
    };
    // Only once, for the scene as first mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Changing the frameloop draws nothing by itself: ask for the first frame,
  // then tell the page once it is on screen.
  useEffect(() => {
    if (!ready) return;
    let id = requestAnimationFrame(() => {
      invalidate();
      id = requestAnimationFrame(() => {
        id = requestAnimationFrame(markConsoleReady);
      });
    });
    return () => cancelAnimationFrame(id);
  }, [ready, invalidate]);

  return null;
}

/**
 * Hangs the console from its chain and moves it: drag to spin, a pendulum
 * swing when the pointer moves, a tilt toward the pointer and a charm that
 * lags behind everything.
 */
function Rig({
  engine,
  pressed,
  onButton,
  reducedMotion,
  colors,
  onEgg,
}: Omit<SceneProps, "active"> & { colors: ConsoleColors }) {
  const swing = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const charmRefs = useRef<(THREE.Group | null)[]>([]);
  // When each charm was last clicked (seconds), read by its own animation.
  const pulses = useRef<number[]>(CHARMS.map(() => -10));
  const { viewport } = useThree();
  const invalidate = useThree((state) => state.invalidate);

  const vh = viewport.height;
  const scale = Math.min(1, (vh - 1.5) / TOTAL_H, viewport.width / 4.2);
  const pivotY = -vh / 2 + 0.7 + TOTAL_H * scale;
  const chainLen = (vh / 2 - pivotY) / scale + 0.4;

  const s = useRef({
    ry: 0,
    ryV: 0,
    target: 0,
    tiltX: 0,
    tiltY: 0,
    swing: 0,
    swingV: 0,
    charms: START.map((a) => ({ a, v: 0, twist: 0, twistV: 0 })),
    lastPx: 0,
    hover: false,
    grab: false,
    dragging: false,
    startX: 0,
    lastX: 0,
    lastT: 0,
  });

  // Any input can start something moving: draw a frame and let the frame loop
  // keep going until everything has settled again.
  useEffect(() => {
    const wake = () => invalidate();
    const events = ["pointermove", "pointerdown", "pointerup", "keydown", "keyup"] as const;
    // Capture phase: the console stops its key events from bubbling.
    events.forEach((e) => window.addEventListener(e, wake, { passive: true, capture: true }));
    return () => events.forEach((e) => window.removeEventListener(e, wake, { capture: true }));
  }, [invalidate]);

  useEffect(() => {
    const st = s.current;
    const move = (e: PointerEvent) => {
      if (!st.grab) return;
      const now = performance.now();
      if (!st.dragging && Math.abs(e.clientX - st.startX) > 5) {
        st.dragging = true;
        st.ryV = 0;
      }
      if (st.dragging) {
        const d = (e.clientX - st.lastX) * 0.011;
        st.ry += d;
        const v = (d / Math.max(8, now - st.lastT)) * 1000;
        st.ryV = st.ryV * 0.5 + v * 0.5;
      }
      st.lastX = e.clientX;
      st.lastT = now;
    };
    const up = () => {
      if (!st.grab) return;
      if (st.dragging) {
        // Settle on the front or the back, carrying some of the flick.
        st.target = Math.round((st.ry + st.ryV * 0.18) / Math.PI) * Math.PI;
      } else if (!reducedMotion) {
        // A plain click on the shell sets it swinging.
        st.swingV += 0.5;
      }
      st.grab = false;
      st.dragging = false;
      document.body.style.cursor = "";
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [reducedMotion]);

  const press = (b: ConsoleButton) => {
    const st = s.current;
    if (b === "reset" && !reducedMotion) {
      // RESET spins the console once, back to the front.
      st.target = Math.round(st.ry / TAU) * TAU + TAU;
    }
    onButton(b);
  };

  const grab = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const st = s.current;
    st.grab = true;
    st.dragging = false;
    st.startX = st.lastX = e.nativeEvent.clientX;
    st.lastT = performance.now();
    document.body.style.cursor = "grabbing";
  };

  const poke = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    pulses.current[i] = performance.now() / 1000;
    if (!reducedMotion) {
      const c = s.current.charms[i];
      c.twistV += 14;
      c.v += 2.5 * Math.sign(CHARMS[i].splay);
    }
    onEgg?.(CHARMS[i].kind);
    invalidate();
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const st = s.current;

    if (!st.dragging) {
      st.ryV += ((st.target - st.ry) * 32 - st.ryV * 9) * dt;
      st.ry += st.ryV * dt;
    }

    const px = reducedMotion ? 0 : state.pointer.x;
    const py = reducedMotion ? 0 : state.pointer.y;
    const k = 1 - Math.exp(-dt * 4);
    // While the pointer is on the console it holds still, so the buttons are easy to hit.
    const hold = st.hover ? 0.25 : 1;
    st.tiltY += (px * 0.18 * hold - st.tiltY) * k;
    st.tiltX += (-py * 0.08 * hold - st.tiltX) * k;

    if (!reducedMotion) {
      // Moving the pointer nudges the pendulum the other way.
      const vpx = THREE.MathUtils.clamp((px - st.lastPx) / Math.max(dt, 1e-3), -4, 4);
      if (!st.hover) st.swingV -= vpx * 0.012;
      const damping = st.hover ? 9 : 3.2;
      st.swingV += (-18 * Math.sin(st.swing) - damping * st.swingV) * dt;
      st.swing = THREE.MathUtils.clamp(st.swing + st.swingV * dt, -0.12, 0.12);

      // The charms hang from the ring and lag behind the swing and the spin.
      // Each one springs toward where it would hang, kept clear of the shell
      // and its neighbours, so at rest it sits still against them.
      const lag = -st.swing * 1.4 - THREE.MathUtils.clamp(st.ryV * 0.04, -0.6, 0.6);
      const goals = CHARMS.map((c) => c.splay + lag);
      settle(goals);
      st.charms.forEach((c, i) => {
        const rest = CHARMS[i].splay;
        c.v += ((goals[i] - c.a) * 45 - c.v * 3) * dt;
        c.a = THREE.MathUtils.clamp(c.a + c.v * dt, rest - 0.9, rest + 0.9);
        // Within a degree of rest and barely moving: settle exactly there, or
        // the spring and the collisions trade a sub-pixel wobble forever and
        // the scene never stops drawing.
        if (Math.abs(goals[i] - c.a) < 0.02 && Math.abs(c.v) < 0.5) {
          c.a = goals[i];
          c.v = 0;
        }
        c.twistV += (-c.twist * 25 - c.twistV * 2.5 + st.ryV * 0.5) * dt;
        c.twist += c.twistV * dt;
      });
      // They rest against the shell and each other but never pass through:
      // whatever got pushed out stops moving inward.
      const angles = st.charms.map((c) => c.a);
      settle(angles).forEach((moved, i) => {
        const c = st.charms[i];
        c.a = angles[i];
        const out = Math.sign(CHARMS[i].splay) || 1;
        if (moved && c.v * out < 0) c.v = 0;
      });
    }
    st.lastPx = px;

    // Keep drawing only while something is still visibly moving.
    const hold2 = st.hover ? 0.25 : 1;
    const still =
      !st.dragging &&
      !st.grab &&
      Math.abs(st.target - st.ry) < 1e-4 &&
      Math.abs(st.ryV) < 1e-3 &&
      Math.abs(px * 0.18 * hold2 - st.tiltY) < 1e-4 &&
      Math.abs(-py * 0.08 * hold2 - st.tiltX) < 1e-4 &&
      (reducedMotion ||
        (Math.abs(st.swing) < 1e-4 &&
          Math.abs(st.swingV) < 1e-3 &&
          st.charms.every((c) => Math.abs(c.v) < 1e-3 && Math.abs(c.twistV) < 1e-3 && Math.abs(c.twist) < 1e-4)));
    if (!still) state.invalidate();

    swing.current?.rotation.set(st.tiltX, 0, st.swing);
    spin.current?.rotation.set(0, st.ry + st.tiltY, 0);
    st.charms.forEach((c, i) => charmRefs.current[i]?.rotation.set(0, c.twist, c.a));
  });

  return (
    <>
      <group position={[0, pivotY, 0]} scale={scale}>
        <Chain length={chainLen} color={colors.chain} />
        <group ref={swing}>
          <group
            ref={spin}
            onPointerEnter={() => (s.current.hover = true)}
            onPointerLeave={() => (s.current.hover = false)}
          >
            <SplitRing color={colors.chain} />
            <Connector color={colors.chain} />
            {CHARMS.map((c, i) => {
              const [ax, ay] = ATTACH[i];
              return (
                <group
                  key={c.kind}
                  ref={(g) => {
                    charmRefs.current[i] = g;
                  }}
                  position={[ax, ay, c.z]}
                  rotation={[0, 0, START[i]]}
                  scale={CHARM_SCALE}
                  onClick={poke(i)}
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerOver={() => (document.body.style.cursor = "pointer")}
                  onPointerOut={() => (document.body.style.cursor = "")}
                >
                  <JumpRing color={colors.chain} />
                  {c.kind === "cartridge" && <Charm color={colors.charm} pulses={pulses} index={i} />}
                  {c.kind === "ball" && <BallCharm pulses={pulses} index={i} />}
                  {c.kind === "clapper" && <ClapperCharm pulses={pulses} index={i} />}
                  {c.kind === "code" && <KeycapCharm accent={colors.charm} pulses={pulses} index={i} />}
                </group>
              );
            })}
            <group position={[0, BODY_Y, 0]}>
              <Body colors={colors} onGrab={grab} />
              <Screen engine={engine} bezel={colors.bezel} />
              <Controls pressed={pressed} onButton={press} color={colors.buttons} action={colors.action} a={colors.a} b={colors.b} />
              <Back shell={colors.shell} />
            </group>
          </group>
        </group>
      </group>
      {/* Rendered once: a soft blob under a gently swinging console reads the
          same, and it saves a depth pass and two blur passes every frame. */}
      <ContactShadows
        frames={1}
        position={[0, -vh / 2 + 0.5, 0]}
        opacity={0.3}
        blur={2.8}
        scale={7}
        far={3}
      />
    </>
  );
}

/** Mixes toward black; a negative amount mixes toward white instead. */
function darken(hex: string, amount: number) {
  const target = new THREE.Color(amount < 0 ? "#ffffff" : "#000000");
  return "#" + new THREE.Color(hex).lerp(target, Math.abs(amount)).getHexString();
}

// Metal parts share one material per colour instead of one each.
const metals = new Map<string, THREE.MeshStandardMaterial>();
function metal(color: string) {
  let m = metals.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.25 });
    metals.set(color, m);
  }
  return m;
}

function MetalMaterial({ color }: { color: string }) {
  return <primitive object={metal(color)} attach="material" />;
}

/** Many identical beads drawn in a single call. */
function Beads({ positions, radius, color }: { positions: [number, number, number][]; radius: number; color: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.SphereGeometry(radius, 12, 8), [radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    positions.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2])));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions]);
  return <instancedMesh ref={ref} args={[geo, metal(color), positions.length]} />;
}

/** Ball chain hanging straight down from the top of the view to the pivot. */
function Chain({ length, color }: { length: number; color: string }) {
  const count = Math.max(2, Math.ceil(length / BEAD));
  const positions = useMemo(
    () => Array.from({ length: count }, (_, i) => [0, 0.04 + i * BEAD, 0] as [number, number, number]),
    [count],
  );
  return (
    <group>
      <mesh position={[0, length / 2, 0]}>
        <cylinderGeometry args={[0.012, 0.012, length, 6]} />
        <MetalMaterial color={color} />
      </mesh>
      <Beads positions={positions} radius={0.045} color={color} />
    </group>
  );
}

function SplitRing({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[0, RING_Y, 0]}>
        <torusGeometry args={[RING_R, 0.032, 12, 48]} />
        <MetalMaterial color={color} />
      </mesh>
      {/* The second turn of the split ring, slightly offset. */}
      <mesh position={[0, RING_Y, 0.05]} rotation={[0, 0, 0.5]}>
        <torusGeometry args={[RING_R, 0.03, 12, 48, Math.PI * 1.2]} />
        <MetalMaterial color={color} />
      </mesh>
    </group>
  );
}

/** Short bead chain from the bottom of the split ring down to the body's lug. */
function Connector({ color }: { color: string }) {
  const positions = useMemo(() => {
    const top = RING_Y - RING_R - 0.06;
    const bottom = LUG_Y + 0.2;
    const count = Math.max(2, Math.round((top - bottom) / BEAD));
    return Array.from(
      { length: count + 1 },
      (_, i) => [0, top - ((top - bottom) * i) / count, 0] as [number, number, number],
    );
  }, []);
  return (
    <group>
      <Beads positions={positions} radius={0.04} color={color} />
      {/* Small ring linking the beads to the lug. */}
      <mesh position={[0, LUG_Y + 0.1, 0]}>
        <torusGeometry args={[0.09, 0.022, 10, 28]} />
        <MetalMaterial color={color} />
      </mesh>
    </group>
  );
}

/** The little ring every charm hangs from, turned to thread the split ring. */
function JumpRing({ color }: { color: string }) {
  return (
    <mesh position={[0, -0.06, 0]} rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[0.06, 0.014, 8, 24]} />
      <MetalMaterial color={color} />
    </mesh>
  );
}

interface CharmProps {
  /** Click times per charm, in seconds. */
  pulses: RefObject<number[]>;
  index: number;
}

/** 0 → 1 over `length` seconds after the charm was last clicked, then 1. */
function since(pulses: RefObject<number[]>, index: number, length: number) {
  const t = performance.now() / 1000 - (pulses.current?.[index] ?? -10);
  return Math.min(1, Math.max(0, t / length));
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A tiny acrylic game cartridge with a pixel heart. Hops when clicked. */
function Charm({ color, pulses, index }: CharmProps & { color: string }) {
  const hop = useRef<THREE.Group>(null);
  const sticker = useMemo(() => {
    const t = canvasTexture(64, 48, (ctx) => {
      ctx.fillStyle = "#f4f1ea";
      ctx.fillRect(0, 0, 64, 48);
      const heart = [".##.##..", "#######.", "#######.", ".#####..", "..###...", "...#...."];
      ctx.fillStyle = color;
      heart.forEach((row, y) =>
        [...row].forEach((c, x) => c === "#" && ctx.fillRect(14 + x * 5, 8 + y * 5, 5, 5)),
      );
    });
    t.magFilter = THREE.NearestFilter;
    return t;
  }, [color]);
  useEffect(() => () => sticker.dispose(), [sticker]);

  useFrame((state) => {
    const p = since(pulses, index, 0.5);
    if (p < 1) state.invalidate();
    hop.current?.position.setY(-0.33 + Math.sin(p * Math.PI) * 0.06);
  });

  return (
    <group ref={hop} position={[0, -0.33, 0]}>
      <RoundedBox args={[0.34, 0.42, 0.08]} radius={0.03} smoothness={3}>
        {/* Glossy translucent acrylic. Real transmission would re-render the
            whole scene every frame for a 2 cm charm. */}
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={0.88}
          roughness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.08}
          specularIntensity={1}
        />
      </RoundedBox>
      {[1, -1].map((side) => (
        <mesh
          key={side}
          position={[0, -0.02, side * 0.042]}
          rotation={[0, side > 0 ? 0 : Math.PI, 0]}
        >
          <planeGeometry args={[0.26, 0.2]} />
          <meshStandardMaterial map={sticker} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/** A football: white with black patches. Bounces when clicked. */
function BallCharm({ pulses, index }: CharmProps) {
  const ball = useRef<THREE.Mesh>(null);
  const skin = useMemo(
    () =>
      canvasTexture(256, 128, (ctx) => {
        ctx.fillStyle = "#f7f6f2";
        ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = "#1b1b1f";
        // Pentagons on an equirectangular map, staggered like a real ball.
        const spots: [number, number, number][] = [
          [32, 64, 15], [96, 64, 15], [160, 64, 15], [224, 64, 15],
          [0, 26, 12], [64, 26, 12], [128, 26, 12], [192, 26, 12], [256, 26, 12],
          [0, 102, 12], [64, 102, 12], [128, 102, 12], [192, 102, 12], [256, 102, 12],
        ];
        for (const [cx, cy, r] of spots) {
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = -Math.PI / 2 + (k * TAU) / 5;
            ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
          ctx.fill();
        }
        ctx.fillRect(0, 0, 256, 6);
        ctx.fillRect(0, 122, 256, 6);
      }),
    [],
  );
  useEffect(() => () => skin.dispose(), [skin]);

  useFrame((state) => {
    const p = since(pulses, index, 0.6);
    if (p < 1) state.invalidate();
    // Two shrinking bounces.
    const b = Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p) * 0.09;
    ball.current?.position.setY(-0.27 + b);
    ball.current?.rotation.set(0, 0, -p * TAU);
  });

  return (
    <group>
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.06, 6]} />
        <MetalMaterial color="#cfd3dc" />
      </mesh>
      <mesh ref={ball} position={[0, -0.27, 0]}>
        <sphereGeometry args={[0.15, 32, 20]} />
        <meshPhysicalMaterial map={skin} roughness={0.45} clearcoat={0.6} clearcoatRoughness={0.3} />
      </mesh>
    </group>
  );
}

/** A film clapperboard. Its striped top snaps shut when clicked. */
function ClapperCharm({ pulses, index }: CharmProps) {
  const arm = useRef<THREE.Group>(null);
  const stripes = useMemo(
    () =>
      canvasTexture(128, 24, (ctx) => {
        ctx.fillStyle = "#1b1b1f";
        ctx.fillRect(0, 0, 128, 24);
        ctx.fillStyle = "#f7f6f2";
        for (let x = -24; x < 128; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 24);
          ctx.lineTo(x + 16, 24);
          ctx.lineTo(x + 32, 0);
          ctx.lineTo(x + 16, 0);
          ctx.fill();
        }
      }),
    [],
  );
  const slate = useMemo(
    () =>
      canvasTexture(128, 96, (ctx) => {
        ctx.fillStyle = "#26262c";
        ctx.fillRect(0, 0, 128, 96);
        ctx.strokeStyle = "#e9e6dd";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(8, 40);
        ctx.lineTo(120, 40);
        ctx.moveTo(64, 40);
        ctx.lineTo(64, 88);
        ctx.stroke();
        ctx.fillStyle = "#e9e6dd";
        ctx.font = "bold 22px monospace";
        ctx.textAlign = "center";
        ctx.fillText("TAKE", 64, 30);
        ctx.fillText("1", 34, 74);
        ctx.fillText("26", 94, 74);
      }),
    [],
  );
  useEffect(
    () => () => {
      stripes.dispose();
      slate.dispose();
    },
    [stripes, slate],
  );

  useFrame((state) => {
    const p = since(pulses, index, 0.7);
    if (p < 1) state.invalidate();
    // Rests a little open; on a click it opens wide, then claps shut and settles.
    const open = p < 0.3 ? 0.22 + (p / 0.3) * 0.45 : p < 0.45 ? 0.67 * (1 - (p - 0.3) / 0.15) : 0.22 * ((p - 0.45) / 0.55);
    arm.current?.rotation.set(0, 0, open);
  });

  const W = 0.38;
  return (
    <group>
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.06, 6]} />
        <MetalMaterial color="#cfd3dc" />
      </mesh>
      {/* Hinge on the left: the striped arm rotates around it. */}
      <group ref={arm} position={[-W / 2, -0.17, 0]}>
        <mesh position={[W / 2, -0.03, 0]}>
          <boxGeometry args={[W, 0.06, 0.05]} />
          <meshStandardMaterial map={stripes} roughness={0.5} />
        </mesh>
      </group>
      <mesh position={[0, -0.24, 0]}>
        <boxGeometry args={[W, 0.06, 0.05]} />
        <meshStandardMaterial map={stripes} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.39, 0]}>
        <boxGeometry args={[W, 0.24, 0.05]} />
        <meshStandardMaterial color="#26262c" roughness={0.6} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh
          key={side}
          position={[0, -0.39, side * 0.026]}
          rotation={[0, side > 0 ? 0 : Math.PI, 0]}
        >
          <planeGeometry args={[W - 0.02, 0.22]} />
          <meshStandardMaterial map={slate} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

/** A keyboard keycap printed with "</>". Presses in when clicked. */
function KeycapCharm({ accent, pulses, index }: CharmProps & { accent: string }) {
  const cap = useRef<THREE.Group>(null);
  const legend = useMemo(
    () =>
      canvasTexture(128, 128, (ctx) => {
        ctx.fillStyle = "#f1eee6";
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = accent;
        ctx.font = "bold 54px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("</>", 64, 66);
      }),
    [accent],
  );
  useEffect(() => () => legend.dispose(), [legend]);

  useFrame((state) => {
    const p = since(pulses, index, 0.35);
    if (p < 1) state.invalidate();
    const d = Math.sin(p * Math.PI);
    cap.current?.scale.set(1 + d * 0.04, 1 + d * 0.04, 1 - d * 0.35);
  });

  return (
    <group>
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.06, 6]} />
        <MetalMaterial color="#cfd3dc" />
      </mesh>
      <group ref={cap} position={[0, -0.3, 0]}>
        <RoundedBox args={[0.3, 0.3, 0.16]} radius={0.05} smoothness={4}>
          <meshPhysicalMaterial color="#f1eee6" roughness={0.5} clearcoat={0.2} />
        </RoundedBox>
        <mesh position={[0, 0, 0.081]}>
          <planeGeometry args={[0.22, 0.22]} />
          <meshStandardMaterial map={legend} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, -0.081]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.22, 0.22]} />
          <meshStandardMaterial map={legend} roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}

function Body({
  colors,
  onGrab,
}: {
  colors: ConsoleColors;
  onGrab: (e: ThreeEvent<PointerEvent>) => void;
}) {
  const ink = darken(colors.shell, 0.5);
  const shellGeo = useMemo(() => squircleShell(), []);
  useEffect(() => () => shellGeo.dispose(), [shellGeo]);
  return (
    <group>
      <mesh
        geometry={shellGeo}
        onPointerDown={onGrab}
        onPointerOver={() => (document.body.style.cursor ||= "grab")}
        onPointerOut={() => {
          if (document.body.style.cursor === "grab") document.body.style.cursor = "";
        }}
      >
        <meshPhysicalMaterial
          color={colors.shell}
          roughness={0.55}
          clearcoat={0.3}
          clearcoatRoughness={0.45}
          sheen={0.4}
          sheenColor="#ffffff"
        />
      </mesh>

      {/* Lug on top that the key ring passes through. */}
      <mesh position={[0, H / 2 + 0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.13, 0.065, 16, 32]} />
        <meshPhysicalMaterial color={colors.shell} roughness={0.5} clearcoat={0.35} />
      </mesh>

      <Label text="SELECT" position={[-0.46, -0.87, FRONT + 0.002]} width={0.42} color={ink} />
      <Label text="START" position={[0, -0.87, FRONT + 0.002]} width={0.42} color={ink} />
      <Label text="RESET" position={[0.46, -0.87, FRONT + 0.002]} width={0.42} color={ink} />
      <Label text="TOBIAS · PORTFOLIO" position={[-0.62, -2.1, FRONT + 0.002]} width={1.0} color={ink} />
      <Grille position={[0.92, -2.0, FRONT]} color={ink} />
    </group>
  );
}

/** Speaker grille: a few slanted slots, bottom right as on a brick game. */
function Grille({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position} rotation={[0, 0, -0.5]}>
      {[-2, -1, 0, 1, 2].map((i) => (
        <mesh key={i} position={[i * 0.075, 0, 0.001]}>
          <planeGeometry args={[0.03, 0.3 - Math.abs(i) * 0.04]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

/** The shell: a squircle extruded with a soft rounded edge, centred on z = 0. */
function squircleShell() {
  const shape = new THREE.Shape();
  const n = SQUIRCLE_N;
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const x = FACE_A * Math.sign(c) * Math.abs(c) ** (2 / n);
    const y = FACE_B * Math.sign(s) * Math.abs(s) ** (2 / n);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const depth = D - BEVEL_T * 2;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: BEVEL_T,
    bevelSize: BEVEL,
    bevelSegments: 10,
    curveSegments: 1,
  });
  geo.translate(0, 0, -depth / 2);
  // Shared vertices give the rounded edge smooth shading instead of facets.
  geo.deleteAttribute("uv");
  const smooth = mergeVertices(geo, 1e-4);
  geo.dispose();
  smooth.computeVertexNormals();
  return smooth;
}

// The LCD and the printed frame around it.
const SW = 1.92;
const SH = (SW * SCREEN_H) / SCREEN_W;
const BW = SW + 0.42;
const BH = SH + 0.78;
/** The frame sits low so there is room under the LCD for the wordmark. */
const BEZEL_Y = -0.1;

/**
 * The print on the frame: colour stripes across the top, a thin outline
 * round the LCD and a multicoloured BRICK GAME wordmark underneath.
 */
function BezelPrint({ bezel }: { bezel: string }) {
  const texture = useMemo(() => {
    const px = 512 / BW;
    const w = 512;
    const h = Math.round(BH * px);
    return canvasTexture(w, h, (ctx) => {
      ctx.fillStyle = bezel;
      ctx.fillRect(0, 0, w, h);
      // LCD rectangle in canvas pixels.
      const lx = (w - SW * px) / 2;
      const ly = (BH / 2 + BEZEL_Y - SH / 2) * px;
      const lw = SW * px;
      const lh = SH * px;
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(lx - 7, ly - 7, lw + 14, lh + 14);
      // Stripes across the top, right of the LED.
      const colors = ["#e5483f", "#f2b632", "#3aa65f", "#3d7be0"];
      colors.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(lx + 60, ly - 34 + i * 6, lw - 60, 3);
      });
      // Wordmark under the LCD, one colour per letter.
      const word = "BRICK GAME";
      ctx.font = `italic 900 ${Math.round(px * 0.2)}px ${fontFamily()}`;
      ctx.textBaseline = "middle";
      const total = ctx.measureText(word).width;
      let x = (w - total) / 2 - 30;
      const y = ly + lh + (h - ly - lh) / 2 + 2;
      [...word].forEach((ch, i) => {
        ctx.fillStyle = ch === " " ? "transparent" : colors[i % colors.length];
        ctx.fillText(ch, x, y);
        x += ctx.measureText(ch).width;
      });
      ctx.font = `700 ${Math.round(px * 0.075)}px ${fontFamily()}`;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillText("26 IN 1", x + 14, y + 2);
    });
  }, [bezel]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0, BEZEL_Y, 0.0705]}>
      <planeGeometry args={[BW - 0.04, BH - 0.04]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

/** The LCD: a plane whose texture is the engine's canvas, inside the bezel. */
function Screen({ engine, bezel }: { engine: ScreenEngine; bezel: string }) {
  const { ctx, texture } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = SCREEN_W;
    canvas.height = SCREEN_H;
    const ctx = canvas.getContext("2d")!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    return { ctx, texture };
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);

  const material = useRef<THREE.MeshBasicMaterial>(null);
  const invalidate = useThree((state) => state.invalidate);
  // The LCD runs at its own 12 Hz, independent of the render loop, and only
  // asks for a frame when it has something new to show.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      engine.tick();
      if (engine.dirty) invalidate();
    }, TICK * 1000);
    return () => window.clearInterval(timer);
  }, [engine, invalidate]);
  useFrame(() => {
    if (engine.dirty) {
      engine.draw(ctx);
      const map = material.current?.map;
      if (map) map.needsUpdate = true;
    }
  });

  const sw = SW;
  const sh = SH;
  return (
    <group position={[0, 0.78, FRONT]}>
      <RoundedBox args={[BW, BH, 0.1]} radius={0.1} smoothness={4} position={[0, BEZEL_Y, 0.02]}>
        <meshPhysicalMaterial color={bezel} roughness={0.5} clearcoat={0.4} clearcoatRoughness={0.4} />
      </RoundedBox>
      <BezelPrint bezel={bezel} />
      {/* Power LED */}
      <mesh position={[-sw / 2 + 0.05, sh / 2 + 0.14, 0.073]}>
        <circleGeometry args={[0.035, 20]} />
        <meshBasicMaterial color="#ff5a5a" toneMapped={false} />
      </mesh>
      <mesh position={[-sw / 2 + 0.05, sh / 2 + 0.14, 0.072]}>
        <circleGeometry args={[0.08, 24]} />
        <meshBasicMaterial color="#ff5a5a" transparent opacity={0.18} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.072]}>
        <planeGeometry args={[sw, sh]} />
        <meshBasicMaterial ref={material} map={texture} toneMapped={false} />
      </mesh>
      {/* Glass: catches reflections from the environment as the console turns. */}
      <mesh position={[0, 0, 0.076]}>
        <planeGeometry args={[sw, sh]} />
        <meshPhysicalMaterial transparent opacity={0.1} roughness={0.05} clearcoat={1} color="#ffffff" />
      </mesh>
    </group>
  );
}

function setPointer(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

interface ControlsProps {
  pressed: RefObject<PressedMap>;
  onButton: (b: ConsoleButton) => void;
  color: string;
  action: string;
  a: string;
  b: string;
}

/** Four big round direction buttons in a diamond, as on a brick game. */
const PAD = { x: -0.68, y: -1.45, gap: 0.32, r: 0.15 };
const DIRS: { id: ConsoleButton; dx: number; dy: number; rot: number }[] = [
  { id: "up", dx: 0, dy: 1, rot: 0 },
  { id: "down", dx: 0, dy: -1, rot: Math.PI },
  { id: "left", dx: -1, dy: 0, rot: Math.PI / 2 },
  { id: "right", dx: 1, dy: 0, rot: -Math.PI / 2 },
];

function Controls({ pressed, onButton, color, action, a, b }: ControlsProps) {
  const mark = darken(color, -0.7);
  const common = { pressed, onButton };
  return (
    <group>
      {/* Shallow well under the direction buttons. */}
      <mesh position={[PAD.x, PAD.y, FRONT + 0.001]}>
        <circleGeometry args={[PAD.gap + PAD.r + 0.06, 48]} />
        <meshStandardMaterial color="#000000" transparent opacity={0.07} />
      </mesh>
      {DIRS.map((d) => (
        <RoundButton
          key={d.id}
          {...common}
          id={d.id}
          x={PAD.x + d.dx * PAD.gap}
          y={PAD.y + d.dy * PAD.gap}
          r={PAD.r}
          color={color}
        >
          <mesh position={[0, d.dy * 0.01, 0]} rotation={[0, 0, d.rot]}>
            <circleGeometry args={[0.045, 3, Math.PI / 2]} />
            <meshBasicMaterial color={mark} transparent opacity={0.7} />
          </mesh>
        </RoundButton>
      ))}
      <mesh position={[PAD.x, PAD.y, FRONT + 0.002]}>
        <circleGeometry args={[0.04, 24]} />
        <meshBasicMaterial color={action} transparent opacity={0.35} />
      </mesh>

      {/* A: the big rotate button. B: smaller, down and to the left. */}
      <RoundButton {...common} id="a" x={0.85} y={-1.3} r={0.3} color={a}>
        <ButtonLetter letter="A" size={0.3} />
      </RoundButton>
      <RoundButton {...common} id="b" x={0.3} y={-1.72} r={0.19} color={b}>
        <ButtonLetter letter="B" size={0.2} />
      </RoundButton>

      {/* The small round row under the screen. */}
      <RoundButton {...common} id="select" x={-0.46} y={-0.7} r={0.1} color={color} />
      <RoundButton {...common} id="start" x={0} y={-0.7} r={0.1} color={color} />
      <RoundButton {...common} id="reset" x={0.46} y={-0.7} r={0.1} color={color} />
    </group>
  );
}

/** A round domed button. Children are printed on its top. */
function RoundButton({
  id,
  x,
  y,
  r,
  color,
  pressed,
  onButton,
  children,
}: {
  id: ConsoleButton;
  x: number;
  y: number;
  r: number;
  color: string;
  pressed: RefObject<PressedMap>;
  onButton: (b: ConsoleButton) => void;
  children?: ReactNode;
}) {
  const rim = r * 0.5;
  const dome = r * 0.32;
  return (
    <Pressable id={id} pressed={pressed} onButton={onButton} position={[x, y, FRONT]} depth={0.05}>
      {/* Ring in the shell around the button. */}
      <mesh position={[0, 0, 0.002]}>
        <ringGeometry args={[r * 1.02, r * 1.14, 40]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.12} />
      </mesh>
      <mesh position={[0, 0, rim / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r, r * 1.02, rim, 40]} />
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.6} clearcoatRoughness={0.2} />
      </mesh>
      <mesh position={[0, 0, rim]} scale={[1, 1, 0.32]}>
        <sphereGeometry args={[r, 40, 16, 0, TAU, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color={color} roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.15} />
      </mesh>
      <group position={[0, 0, rim + dome + 0.004]}>{children}</group>
    </Pressable>
  );
}

/** The letter moulded into the top of an action button. */
function ButtonLetter({ letter, size }: { letter: string; size: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 86px ${fontFamily()}`;
    ctx.fillText(letter, 64, 70);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [letter]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** A group that sinks into the shell while its button is held. */
function Pressable(props: {
  id: ConsoleButton;
  pressed: RefObject<PressedMap>;
  onButton: (b: ConsoleButton) => void;
  position: [number, number, number];
  depth: number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const amt = useRef(0);
  const invalidate = useThree((state) => state.invalidate);
  const { id, pressed, onButton, position, depth } = props;
  useFrame((_, dt) => {
    if (!ref.current) return;
    const target = pressed.current?.[id] ? 1 : 0;
    amt.current += (target - amt.current) * (1 - Math.exp(-dt * 35));
    ref.current.position.z = position[2] - amt.current * depth;
    if (Math.abs(target - amt.current) > 1e-3) invalidate();
  });
  return (
    <group
      ref={ref}
      position={position}
      onPointerDown={(e) => {
        e.stopPropagation();
        onButton(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setPointer(true);
      }}
      onPointerOut={() => setPointer(false)}
    >
      {props.children}
    </group>
  );
}

function fontFamily() {
  return getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
}

/** A flat text label printed on the shell. */
function Label({
  text,
  position,
  width,
  color,
}: {
  text: string;
  position: [number, number, number];
  width: number;
  color: string;
}) {
  const height = width / 6;
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 40;
    ctx.font = `700 ${size}px ${fontFamily()}`;
    while (ctx.measureText(text).width > 370 && size > 12) {
      size -= 2;
      ctx.font = `700 ${size}px ${fontFamily()}`;
    }
    ctx.fillText(text, 192, 34);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [text, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  );
}

/** The back: battery cover, screws and a printed sticker. */
function Back({ shell }: { shell: string }) {
  const cover = darken(shell, 0.06);
  const line = darken(shell, 0.3);
  const sticker = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 400;
    const ctx = canvas.getContext("2d")!;
    const font = fontFamily();
    ctx.fillStyle = "#f4f1ea";
    ctx.beginPath();
    ctx.roundRect(0, 0, 640, 400, 28);
    ctx.fill();
    ctx.fillStyle = "#111111";
    ctx.font = `900 64px ${font}`;
    ctx.fillText("TOBIAS MACIEL", 40, 100);
    ctx.font = `600 30px ${font}`;
    ctx.fillStyle = "#3f3f46";
    ctx.fillText("Full Stack & DevOps", 40, 150);
    ctx.fillText("MODEL TM-26", 40, 196);
    ctx.font = `500 24px ${font}`;
    ctx.fillText("Made in Argentina", 40, 340);
    // A decorative barcode.
    let x = 400;
    let seed = 7;
    while (x < 600) {
      seed = (seed * 9301 + 49297) % 233280;
      const w = 2 + (seed % 5);
      ctx.fillStyle = "#111111";
      ctx.fillRect(x, 260, w, 90);
      x += w + 3 + (seed % 4);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
  useEffect(() => () => sticker.dispose(), [sticker]);

  return (
    <group>
      <mesh position={[0, 0.7, BACK - 0.002]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.9, 1.19]} />
        <meshStandardMaterial map={sticker} roughness={0.7} />
      </mesh>
      <RoundedBox args={[1.8, 1.2, 0.03]} radius={0.012} smoothness={2} position={[0, -1.05, BACK - 0.006]}>
        <meshPhysicalMaterial color={cover} roughness={0.55} clearcoat={0.2} />
      </RoundedBox>
      <mesh position={[0, -1.05, BACK - 0.022]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.5, 0.02]} />
        <meshBasicMaterial color={line} />
      </mesh>
      {[
        [-0.9, 1.65],
        [0.9, 1.65],
        [-0.9, -1.75],
        [0.9, -1.75],
      ].map(([x, y]) => (
        <group key={`${x}:${y}`} position={[x, y, BACK - 0.008]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.02, 24]} />
            <MetalMaterial color="#b8bcc4" />
          </mesh>
          <mesh position={[0, 0, -0.011]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.09, 0.016, 0.004]} />
            <meshBasicMaterial color="#5b5f66" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
