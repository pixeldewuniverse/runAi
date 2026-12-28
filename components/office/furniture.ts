import * as T from "three";
import type { RoomId } from "@/lib/agents";
import { Builder, C } from "./kit";
import { AREAS, SEATS, TABLE } from "./map";

function desk(b: Builder, x: number, z: number, accent: string) {
  b.at(x, 0, z + 0.95, 0, () => {
    b.box(2, 0.1, 0.85, C.ink, 0, 0.56, 0, "matte", 0.04);
    b.box(0.08, 0.56, 0.7, C.wood, -0.88);
    b.box(0.08, 0.56, 0.7, C.wood, 0.88);
    // Laptop seen from behind, with a lit pixel on the lid.
    b.box(0.72, 0.03, 0.46, C.raised, 0, 0.66, -0.12, "matte", 0.01);
    b.add(new T.BoxGeometry(0.72, 0.46, 0.03), C.raised, 0, 0.9, 0.16, "matte", [0.2, 0, 0]);
    b.add(new T.BoxGeometry(0.1, 0.1, 0.01), accent, 0, 0.9, 0.185, "glow", [0.2, 0, 0]);
    b.cyl(0.07, 0.06, 0.15, accent, 0.72, 0.66, 0.12);
  });
}

function plant(b: Builder, x: number, z: number, s = 1) {
  b.at(x, 0, z, 0, () => {
    b.cyl(0.26 * s, 0.2 * s, 0.42 * s, C.ink);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      const leaf = new T.SphereGeometry(0.19 * s, 10, 8).scale(0.55, 1.9, 0.3);
      b.add(leaf, i % 3 ? "#14a85a" : C.mint, Math.cos(a) * 0.17 * s, (0.72 + (i % 3) * 0.12) * s, Math.sin(a) * 0.17 * s, "matte", [Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5]);
    }
  });
}

function sofa(b: Builder, x: number, z: number, ry: number, w: number, color: string) {
  b.at(x, 0, z, ry, () => {
    b.box(w, 0.34, 0.95, color, 0, 0.12, 0, "matte", 0.14);
    b.box(w, 0.72, 0.28, color, 0, 0.18, -0.42, "matte", 0.13);
    b.box(0.26, 0.55, 0.95, color, -w / 2 + 0.1, 0.12, 0, "matte", 0.12);
    b.box(0.26, 0.55, 0.95, color, w / 2 - 0.1, 0.12, 0, "matte", 0.12);
  });
}

/** Everything that never moves. */
export function buildRooms() {
  const b = new Builder();
  const books = [C.mint, C.cyan, C.magenta, C.ink, C.mute];

  // Building: slab, floors, and the two far walls.
  b.box(18.6, 0.4, 16.6, C.surface, 0, -0.46, 0, "matte", 0.18);
  for (const a of Object.values(AREAS)) b.box(a.w, 0.08, a.d, C.raised, a.x, -0.07, a.z, "matte", 0.04);
  b.box(18.6, 3.4, 0.25, "#1b1534", 0, -0.06, -8.15, "matte", 0.08);
  b.box(0.25, 3.4, 16.6, "#1b1534", -9.15, -0.06, 0, "matte", 0.08);
  b.box(18.3, 0.05, 0.05, C.mint, 0, 3.3, -8, "glow", 0.01);
  b.box(0.05, 0.05, 16.3, C.mint, -9, 3.3, 0, "glow", 0.01);

  // Desks.
  const tone = [C.mint, C.cyan, C.magenta];
  (["scout", "researcher", "strategist", "scriptwriter", "reviewer", "director", "publisher", "deckmaker", "voice", "editor"] as const).forEach((id, i) =>
    desk(b, SEATS[id].x, SEATS[id].z, tone[i % 3]),
  );

  // Riset: bookshelves and a globe.
  for (const x of [-7.3, -4.7]) {
    b.at(x, 0, -7.7, 0, () => {
      b.box(2.3, 2.5, 0.12, C.wood, 0, 0, -0.18);
      for (let s = 0; s < 4; s++) {
        b.box(2.3, 0.07, 0.46, C.wood, 0, 0.12 + s * 0.78);
        if (s === 3) continue;
        for (let i = 0; i < 10; i++) {
          const h = 0.42 + ((i * 7 + s * 5) % 4) * 0.06;
          if ((i + s * 3) % 6 !== 5) b.box(0.15, h, 0.3, books[(i * 3 + s) % 5], -0.95 + i * 0.21, 0.19 + s * 0.78, 0.02, "matte", 0.02);
        }
      }
      b.box(0.07, 2.5, 0.46, C.wood, -1.15);
      b.box(0.07, 2.5, 0.46, C.wood, 1.15);
    });
  }
  b.at(-8.4, 0, -3.6, 0, () => {
    b.cyl(0.3, 0.36, 0.1, C.wood);
    b.cyl(0.05, 0.05, 0.6, C.wood);
    b.ball(0.42, C.cyan, 0, 1);
    b.add(new T.TorusGeometry(0.52, 0.03, 8, 32), C.ink, 0, 1, 0, "matte", [0, 0.6, 0.4]);
  });

  // Brainstorm: round table, whiteboard, sticky notes.
  b.cyl(1.25, 1.25, 0.1, C.ink, TABLE[0], 0.62, TABLE[1]);
  b.cyl(0.14, 0.5, 0.62, C.wood, TABLE[0], 0, TABLE[1]);
  b.box(0.4, 0.02, 0.3, C.magenta, TABLE[0] + 0.4, 0.73, TABLE[1] + 0.5, "matte", 0.005);
  b.box(0.4, 0.02, 0.3, C.cyan, TABLE[0] - 0.5, 0.73, TABLE[1] + 0.35, "matte", 0.005);
  b.at(-8.95, 0, 0.1, Math.PI / 2, () => {
    b.box(3.6, 1.9, 0.08, C.ink, 0, 0.85);
    for (let i = 0; i < 9; i++) b.box(0.42, 0.42, 0.03, tone[(i * 2 + 1) % 3], -1.3 + (i % 3) * 0.6, 1.02 + Math.floor(i / 3) * 0.54, 0.06, "matte", 0.005);
    for (let i = 0; i < 4; i++) b.box(i === 3 ? 0.7 : 1.2, 0.07, 0.03, C.wood, i === 3 ? 0.75 : 1, 2.3 - i * 0.3, 0.05, "matte", 0.01);
  });

  // Render bay: server racks and a microphone.
  for (const x of [3.6, 4.75, 5.9, 7.05]) {
    b.box(1, 1.6, 0.6, "#0f0a20", x, 0, -1.85, "matte", 0.05);
    for (let i = 0; i < 4; i++) b.box(0.84, 0.25, 0.03, C.raised, x, 0.18 + i * 0.36, -1.54, "matte", 0.01);
  }
  b.at(4.6, 0, 1.4, 0, () => {
    b.cyl(0.035, 0.035, 0.4, C.mute, -0.45, 0.66);
    b.add(new T.CapsuleGeometry(0.11, 0.16, 4, 12), C.magenta, -0.45, 1.16, 0);
  });
  b.at(8.2, 0, 1.1, -0.5, () => {
    for (const a of [0, 2.1, 4.2]) b.add(new T.CylinderGeometry(0.03, 0.03, 1.2, 6), C.mute, Math.cos(a) * 0.2, 0.55, Math.sin(a) * 0.2, "matte", [Math.sin(a) * -0.35, 0, Math.cos(a) * 0.35]);
    b.box(0.5, 0.36, 0.55, C.ink, 0, 1.12, 0, "matte", 0.06);
    b.add(new T.CylinderGeometry(0.15, 0.13, 0.24, 20), C.cyan, 0, 1.3, 0.36, "matte", [Math.PI / 2, 0, 0]);
  });

  // Lounge: rug, sofas, coffee bar, arcade machine.
  b.cyl(2.2, 2.2, 0.03, "#3c2468", -5.6, 0.01, 5.5);
  b.cyl(1.85, 1.85, 0.03, "#54308f", -5.6, 0.02, 5.5);
  sofa(b, -6.1, 3.65, 0, 3.6, C.mint);
  sofa(b, -8.2, 6, Math.PI / 2, 2.4, C.cyan);
  b.cyl(0.62, 0.62, 0.08, C.ink, -5.6, 0.4, 5.6);
  b.cyl(0.08, 0.3, 0.4, C.wood, -5.6, 0, 5.6);
  b.cyl(0.08, 0.07, 0.15, C.magenta, -5.4, 0.48, 5.5);
  b.at(5.6, 0, 3.55, 0, () => {
    b.box(3, 0.95, 0.7, C.wood);
    b.box(3.15, 0.08, 0.82, C.ink, 0, 0.95);
    b.box(0.72, 0.66, 0.5, C.magenta, -0.8, 1.03, 0, "matte", 0.1);
    b.box(0.34, 0.12, 0.02, C.ink, -0.8, 1.42, 0.26, "glow", 0.005);
    for (let i = 0; i < 3; i++) b.cyl(0.09, 0.07, 0.17, tone[i], 0.25 + i * 0.32, 1.03);
  });
  b.at(8, 0, 3.75, 0, () => {
    b.box(1, 2, 0.8, C.magenta, 0, 0, -0.1, "matte", 0.1);
    b.box(0.8, 0.16, 0.5, C.ink, 0, 0.92, 0.36, "matte", 0.04);
    b.ball(0.08, C.mint, -0.2, 1.15, 0.4);
    b.box(0.76, 0.2, 0.04, C.cyan, 0, 1.75, 0.31, "glow", 0.01);
  });
  for (const [x, z, col] of [[4.4, 5.6, C.cyan], [6.4, 6.6, C.mint]] as const) b.add(new T.SphereGeometry(0.55, 24, 16).scale(1, 0.62, 1), col, x, 0.32, z);

  plant(b, -8.35, -2.4, 1.1);
  plant(b, 8.35, -7.4, 1.25);
  plant(b, 0.2, -7.55, 1);
  plant(b, 8.35, 6.3, 1.15);
  plant(b, -8.4, 2.7, 1);

  // Low glass partitions between the rooms.
  const glass = new T.MeshStandardMaterial({ color: "#b9a8ff", transparent: true, opacity: 0.13, roughness: 0.1, depthWrite: false });
  const group = b.build();
  for (const [w, d, x, z] of [
    [6.3, 0.06, -5.5, -2.75],
    [0.06, 4.6, -2.05, -5.3],
    [0.06, 3, 1.4, 0.9],
    [7.6, 0.06, -4.8, 2.65],
    [6.8, 0.06, 5.2, 2.65],
  ]) {
    const pane = new T.Mesh(new T.BoxGeometry(w, 0.95, d), glass);
    pane.position.set(x, 0.48, z);
    group.add(pane);
  }
  return group;
}

/** Colored light of each room; brighter while someone works there. */
export const ROOM_LIGHT: Record<RoomId, string> = {
  riset: C.cyan,
  studio: C.magenta,
  brainstorm: C.mint,
  render: C.cyan,
  lounge: "#7a4be0",
};
