import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { AgentId, RoomId } from "@/lib/agents";
import type { AgentState } from "@/lib/types";
import { C } from "./kit";
import { REST, route, SEATS } from "./map";

const profile = new T.CatmullRomCurve3(
  [[0, 1.2], [0.08, 1.1], [0.22, 0.92], [0.39, 0.68], [0.44, 0.44], [0.38, 0.2], [0.22, 0.05], [0, 0]].map(([x, y]) => new T.Vector3(x, y, 0)),
  false,
  "centripetal",
).getPoints(32);

const FACE_Y = 0.6;
const FACE_R = 0.43;

/** Capsule-shaped visor wrapped around the body. */
function visor() {
  const g = new T.PlaneGeometry(2, 2, 24, 10);
  const pos = g.attributes.position;
  const half = 0.15;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) * half;
    const x = pos.getX(i) * (0.2 + Math.sqrt(half * half - y * y));
    // Follow the body, which gets narrower toward the top.
    const r = FACE_R - y * 0.55 + 0.03;
    pos.setXYZ(i, Math.sin(x / FACE_R) * r, y, Math.cos(x / FACE_R) * r);
  }
  g.computeVertexNormals();
  return g;
}

/** Shared by all agents. */
export const botParts = () => ({
  body: new T.LatheGeometry(profile.map((p) => new T.Vector2(Math.max(0, p.x), p.y)).reverse(), 32),
  visor: visor(),
  eye: new RoundedBoxGeometry(0.085, 0.15, 0.03, 2, 0.014),
  arm: new T.CapsuleGeometry(0.06, 0.18, 4, 10).translate(0, -0.12, 0),
  stem: new T.CylinderGeometry(0.018, 0.018, 0.14, 8),
  pixel: new T.BoxGeometry(0.11, 0.11, 0.11),
  hit: new T.CylinderGeometry(0.6, 0.6, 1.6, 8),
  dark: new T.MeshStandardMaterial({ color: "#0c0618", roughness: 0.2, metalness: 0.2 }),
  hidden: new T.MeshBasicMaterial({ visible: false }),
});

const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** A 3D Dewbot. Hovers, walks between rooms, and acts out the agent's state. */
export class Bot {
  readonly root = new T.Group();
  private tilt = new T.Group();
  private arms: T.Mesh[] = [];
  private eyes: T.Mesh[] = [];
  private pixel: T.Mesh;
  private led: T.MeshBasicMaterial;
  private path: [number, number][] = [];
  private room: RoomId | null = null;
  private seed: number;
  state: AgentState = "idle";

  constructor(
    readonly id: AgentId,
    color: string,
    parts: ReturnType<typeof botParts>,
    index: number,
  ) {
    this.seed = index * 1.7;
    const skin = new T.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.05 });
    this.led = new T.MeshBasicMaterial({ color: C.cyan });
    const mesh = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => {
      const e = new T.Mesh(g, m);
      e.position.set(x, y, z);
      this.tilt.add(e);
      return e;
    };
    mesh(parts.body, skin, 0, 0, 0).castShadow = true;
    mesh(parts.visor, parts.dark, 0, FACE_Y, 0);
    this.eyes = [-0.32, 0.32].map((a) => {
      const eye = mesh(parts.eye, this.led, Math.sin(a) * 0.47, FACE_Y, Math.cos(a) * 0.47);
      eye.rotation.set(-0.4, a, 0, "YXZ");
      return eye;
    });
    this.arms = [-0.46, 0.46].map((x) => mesh(parts.arm, skin, x, 0.52, 0.03));
    mesh(parts.stem, parts.dark, 0, 1.24, 0);
    this.pixel = mesh(parts.pixel, this.led, 0, 1.36, 0);
    const hit = mesh(parts.hit, parts.hidden, 0, 0.7, 0);
    hit.userData.agent = id;
    this.root.add(this.tilt);
  }

  private get home() {
    return this.room === "lounge" ? REST[this.id] : SEATS[this.id];
  }

  /** `instant` skips the walk (first load, reduced motion). */
  set(state: AgentState, room: RoomId, instant: boolean) {
    this.state = state;
    this.led.color.set(state === "error" ? "#ff6b6b" : state === "waiting" ? C.magenta : C.cyan);
    if (room === this.room) return;
    const from = this.room;
    this.room = room;
    if (instant || !from) {
      this.path = [];
      this.root.position.set(this.home.x, 0, this.home.z);
      this.root.rotation.y = this.home.face;
    } else {
      this.path = route(this.id, from, room);
    }
  }

  update(t: number, dt: number, still: boolean) {
    const p = this.root.position;
    const time = t + this.seed;
    let hover = 0.1;
    let lean = 0;
    let sway = 0;
    const walking = this.path.length > 0;

    if (walking) {
      let left = dt * 3.2;
      while (left > 0 && this.path.length) {
        const [x, z] = this.path[0];
        const d = Math.hypot(x - p.x, z - p.z);
        if (d > 0.02) this.root.rotation.y = turn(this.root.rotation.y, Math.atan2(x - p.x, z - p.z), Math.min(1, dt * 9));
        if (d <= left) {
          p.set(x, 0, z);
          this.path.shift();
        } else {
          p.x += ((x - p.x) / d) * left;
          p.z += ((z - p.z) / d) * left;
        }
        left -= d;
      }
      hover = 0.1 + Math.abs(Math.sin(time * 8)) * 0.09;
      lean = 0.14;
    } else {
      const look = this.state === "idle" && !still ? Math.sin(time * 0.45) * 0.45 : 0;
      this.root.rotation.y = turn(this.root.rotation.y, this.home.face + look, still ? 1 : Math.min(1, dt * 4));
      if (!still) {
        if (this.state === "working") {
          hover = 0.1 + Math.sin(time * 5) * 0.02;
          sway = Math.sin(time * 2.4) * 0.05;
          lean = 0.1;
        } else if (this.state === "waiting") hover = 0.1 + Math.abs(Math.sin(time * 3.4)) * 0.2;
        else if (this.state === "error") sway = Math.sin(time * 22) * 0.05 * (Math.sin(time * 1.6) > 0.3 ? 1 : 0);
        else hover = 0.1 + Math.sin(time * 1.6) * 0.05;
      }
    }
    this.tilt.position.y = hover;
    this.tilt.rotation.set(lean, 0, sway);

    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      const typing = this.state === "working" && !walking;
      const x = typing ? -1.25 + (still ? 0 : Math.sin(time * 15 + i * 2) * 0.24) : walking ? Math.sin(time * 8 + i * Math.PI) * 0.7 : 0;
      const raised = this.state === "waiting" && i === 1 && !walking;
      arm.rotation.set(x, 0, side * (raised ? 2.5 + (still ? 0 : Math.sin(time * 9) * 0.3) : 0.25));
    });

    const blink = !still && time % 4.3 < 0.13 ? 0.1 : 1;
    const open = this.state === "idle" && !walking ? 0.55 : this.state === "error" ? 0.35 : 1;
    this.eyes.forEach((e, i) => {
      e.scale.y = open * blink;
      e.rotation.z = this.state === "error" ? (i ? 0.5 : -0.5) : 0;
    });
    this.pixel.rotation.y = still ? 0 : this.state === "idle" ? 0 : time * 3;
  }
}
