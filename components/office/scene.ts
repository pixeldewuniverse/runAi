import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AGENTS, ROOMS, type AgentId, type RoomId } from "@/lib/agents";
import type { AgentStatusRow } from "@/lib/types";
import { Bot, botParts } from "./bot";
import { buildRooms, ROOM_LIGHT } from "./furniture";
import { C, monogram, textPlane } from "./kit";
import { AREAS, TABLE } from "./map";

export type Focus = RoomId | AgentId | null;
export type ScreenPoint = { x: number; y: number; visible: boolean };

interface Hooks {
  onPick: (id: AgentId | null) => void;
  /** Called every frame with the position above each agent's head, in CSS pixels. */
  onFrame: (at: (id: AgentId) => ScreenPoint) => void;
}

const YAW = 0.62;

/** The Pixeldew Office. Plain three.js, driven by `setAgents` and `setFocus`. */
export class OfficeScene {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(26, 1, 1, 120);
  private bots = new Map<AgentId, Bot>();
  private lights = {} as Record<RoomId, T.PointLight>;
  private busy = new Set<RoomId>();
  private spin: ((t: number) => void)[] = [];
  private clock = new T.Timer();
  private raf = 0;
  private running = false;
  private ready = false;
  /** Steeper on narrow screens, so the building fills more of the height. */
  private pitch = 0.66;
  private yaw = YAW;
  private yawTo = YAW;
  private look = new T.Vector3();
  private distance = 40;
  private focus: Focus = null;
  private drag: { x: number; yaw: number; moved: boolean } | null = null;
  private cleanup: (() => void)[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private hooks: Hooks,
    private still: boolean,
  ) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.toneMapping = T.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;

    const pmrem = new T.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    const sun = new T.DirectionalLight("#fff4ff", 1.7);
    sun.position.set(7, 15, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 });
    this.scene.add(sun, buildRooms());

    for (const { id } of ROOMS) {
      const a = AREAS[id];
      const light = new T.PointLight(ROOM_LIGHT[id], 6, 9, 1.6);
      light.position.set(a.x, 2.6, a.z);
      this.lights[id] = light;
      this.scene.add(light);
    }
    this.addMoving();

    const parts = botParts();
    AGENTS.forEach((a, i) => {
      const bot = new Bot(a.id, a.color, parts, i);
      this.bots.set(a.id, bot);
      this.scene.add(bot.root);
    });

    // Floor names need the brand font, which may still be loading.
    void document.fonts.load('700 96px "League Spartan Variable"').finally(() => {
      if (!this.running && this.raf < 0) return;
      this.addNames();
      if (this.still) this.draw(0);
    });
    this.listen();
    this.resize();
  }

  private addNames() {
    for (const { id, label } of ROOMS) {
      const a = AREAS[id];
      const text = textPlane(label, 0.62, C.ink);
      text.rotation.x = -Math.PI / 2;
      // Studio and render have tall furniture on their right side.
      const side = id === "studio" || id === "render" ? -1 : 1;
      text.position.set(a.x + side * (a.w / 2 - text.userData.width / 2 - 0.15), 0.03, a.z + a.d / 2 - 0.36);
      (text.material as T.MeshBasicMaterial).opacity = 0.75;
      this.scene.add(text);
    }
    const sign = textPlane("Pixeldew Office", 0.95, C.ink);
    sign.position.set(5.1, 2.32, -7.99);
    this.scene.add(sign);
  }

  /** Logo, screens, rack lights, and the idea bulb. */
  private addMoving() {
    const { mark, pixel } = monogram();
    const mint = new T.MeshStandardMaterial({ color: C.mint, emissive: C.mint, emissiveIntensity: 0.55, roughness: 0.35 });
    const logo = new T.Group();
    const drop = new T.Mesh(pixel, mint);
    logo.add(new T.Mesh(mark, mint), drop);
    logo.position.set(1.05, 2.15, -8);
    logo.scale.setScalar(1.5);
    this.scene.add(logo);
    // The pixel lets go of the P, falls, and fades back in.
    this.spin.push((t) => {
      const k = t % 4;
      drop.position.y = k < 1 ? -0.42 * k * k : 0;
      drop.scale.setScalar(k < 1 ? 1 - k * 0.5 : Math.min(1, Math.max(0.001, (k - 1.3) * 3)));
    });

    // Wall screen in the studio: a video timeline that keeps playing.
    const board = new T.Group();
    board.position.set(4.6, 1.28, -7.95);
    const plate = new T.Mesh(new T.BoxGeometry(5.4, 1.15, 0.08), new T.MeshStandardMaterial({ color: "#0c0618", roughness: 0.3 }));
    board.add(plate);
    const clip = new T.PlaneGeometry(1, 0.2);
    [
      [-1.7, 0.3, 1.6, C.mint], [0.2, 0.3, 1.9, C.cyan], [1.75, 0.3, 0.9, C.magenta],
      [-1.2, 0, 2.6, C.magenta], [1.2, 0, 1.9, C.mint],
      [-1.9, -0.3, 1.2, C.cyan], [0.1, -0.3, 2.5, "#6b4bd8"], [1.9, -0.3, 0.7, C.ink],
    ].forEach(([x, y, w, color]) => {
      const m = new T.Mesh(clip, new T.MeshBasicMaterial({ color: color as string }));
      m.position.set(x as number, y as number, 0.05);
      m.scale.x = w as number;
      board.add(m);
    });
    const head = new T.Mesh(new T.PlaneGeometry(0.05, 1), new T.MeshBasicMaterial({ color: "#ffffff" }));
    head.position.z = 0.06;
    board.add(head);
    this.scene.add(board);
    this.spin.push((t) => (head.position.x = -2.5 + ((t * 0.7) % 5)));

    // Rack lights: one instanced mesh, blinking on their own rhythm.
    const leds = new T.InstancedMesh(new T.BoxGeometry(0.07, 0.07, 0.03), new T.MeshBasicMaterial(), 64);
    const m4 = new T.Matrix4();
    const on = [C.mint, C.cyan, C.magenta].map((c) => new T.Color(c));
    const off = new T.Color("#2c2450");
    for (let i = 0; i < 64; i++) {
      const rack = Math.floor(i / 16);
      const row = Math.floor((i % 16) / 4);
      leds.setMatrixAt(i, m4.makeTranslation(3.6 + rack * 1.15 - 0.3 + (i % 4) * 0.13, 0.3 + row * 0.36, -1.51));
      leds.setColorAt(i, on[i % 3]);
    }
    leds.frustumCulled = false;
    this.scene.add(leds);
    let last = -1;
    this.spin.push((t) => {
      const speed = this.busy.has("render") ? 9 : 2;
      const step = Math.floor(t * speed);
      if (step === last) return;
      last = step;
      for (let i = 0; i < 64; i++) leds.setColorAt(i, (i * 7 + step * 3) % 5 < 3 ? on[(i * 5) % 3] : off);
      leds.instanceColor!.needsUpdate = true;
    });

    // Arcade screen: a pixel that hops around.
    const game = new T.Group();
    game.position.set(8, 1.36, 4.06);
    const px = new T.PlaneGeometry(0.09, 0.09);
    game.add(new T.Mesh(new T.PlaneGeometry(0.76, 0.52), new T.MeshBasicMaterial({ color: "#0c0618" })));
    const hero = new T.Mesh(px, new T.MeshBasicMaterial({ color: C.mint }));
    const foe = new T.Mesh(px, new T.MeshBasicMaterial({ color: C.magenta }));
    game.add(hero, foe);
    this.scene.add(game);
    this.spin.push((t) => {
      const s = Math.floor(t * 5);
      hero.position.set(-0.28 + (s % 7) * 0.09, -0.15 + (s % 7 === 3 ? 0.18 : 0), 0.01);
      foe.position.set(0.28 - (Math.floor(s / 2) % 7) * 0.09, -0.15, 0.01);
    });

    // Idea pixel above the brainstorm table.
    const idea = new T.Mesh(new T.BoxGeometry(0.42, 0.42, 0.42), new T.MeshStandardMaterial({ color: C.mint, emissive: C.mint, emissiveIntensity: 0.4, roughness: 0.3 }));
    idea.castShadow = true;
    this.scene.add(idea);
    this.spin.push((t) => {
      const fast = this.busy.has("brainstorm") ? 2.2 : 0.6;
      idea.position.set(TABLE[0], 1.75 + Math.sin(t * 1.3) * 0.1, TABLE[1]);
      idea.rotation.set(t * 0.4 * fast, t * 0.7 * fast, 0);
    });

    // Dew pixels drifting up through the building.
    const dew = new T.InstancedMesh(new T.BoxGeometry(0.07, 0.07, 0.07), new T.MeshBasicMaterial({ transparent: true, opacity: 0.55 }), 36);
    for (let i = 0; i < 36; i++) dew.setColorAt(i, on[i % 3]);
    dew.frustumCulled = false;
    this.scene.add(dew);
    this.spin.push((t) => {
      for (let i = 0; i < 36; i++) {
        const y = ((i * 0.37 + t * (0.12 + (i % 5) * 0.03)) % 1) * 4.6;
        const s = Math.sin((y / 4.6) * Math.PI);
        m4.makeScale(s, s, s).setPosition(((i * 5.3) % 17) - 8.5, y, ((i * 3.7) % 15) - 7.5);
        dew.setMatrixAt(i, m4);
      }
      dew.instanceMatrix.needsUpdate = true;
    });
  }

  setAgents(agents: AgentStatusRow[]) {
    this.busy.clear();
    for (const a of agents) {
      const bot = this.bots.get(a.id);
      // Work that began moments ago (say, on the Deck page) is still worth watching from the start.
      const fresh = a.state === "working" && Date.now() - new Date(a.updated_at).getTime() < 15_000;
      if (!this.ready && fresh) bot?.set("idle", "lounge", true);
      bot?.set(a.state, a.room, this.still || (!this.ready && !fresh));
      if (a.state === "working") this.busy.add(a.room);
    }
    this.ready = true;
    if (this.still) this.draw(0);
  }

  setFocus(focus: Focus) {
    this.focus = focus;
    if (this.still) this.draw(0);
  }

  private listen() {
    const on = <K extends keyof HTMLElementEventMap>(name: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      this.canvas.addEventListener(name, fn);
      this.cleanup.push(() => this.canvas.removeEventListener(name, fn));
    };
    on("pointerdown", (e) => (this.drag = { x: e.clientX, yaw: this.yawTo, moved: false }));
    on("pointermove", (e) => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag.x;
      if (Math.abs(dx) > 6 && !this.drag.moved) {
        this.drag.moved = true;
        this.canvas.setPointerCapture(e.pointerId);
      }
      // Stay on the open side of the building.
      if (this.drag.moved) this.yawTo = T.MathUtils.clamp(this.drag.yaw - dx * 0.006, 0.12, 1.4);
      if (this.still) this.draw(0);
    });
    on("pointercancel", () => (this.drag = null));
    on("pointerup", (e) => {
      if (this.drag && !this.drag.moved) this.pick(e);
      this.drag = null;
    });

    const size = new ResizeObserver(() => this.resize());
    size.observe(this.canvas.parentElement!);
    let inView = true;
    const update = () => (inView && document.visibilityState === "visible" ? this.start() : this.stop());
    const seen = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    seen.observe(this.canvas);
    document.addEventListener("visibilitychange", update);
    this.cleanup.push(
      () => size.disconnect(),
      () => seen.disconnect(),
      () => document.removeEventListener("visibilitychange", update),
    );
  }

  private pick(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const hit = ray.intersectObjects([...this.bots.values()].map((b) => b.root)).find((h) => h.object.userData.agent);
    this.hooks.onPick((hit?.object.userData.agent as AgentId) ?? null);
  }

  private resize() {
    const el = this.canvas.parentElement!;
    if (!el.clientWidth || !el.clientHeight) return;
    this.renderer.setSize(el.clientWidth, el.clientHeight, false);
    this.camera.aspect = el.clientWidth / el.clientHeight;
    this.pitch = this.camera.aspect < 1.2 ? 0.8 : 0.66;
    this.camera.updateProjectionMatrix();
    this.placeCamera(1);
    this.draw(0);
  }

  /** What the camera should look at, and the box that has to fit in view. */
  private target() {
    const f = this.focus;
    if (f && f in AREAS) {
      const a = AREAS[f as RoomId];
      return { at: new T.Vector3(a.x, 0.6, a.z), w: a.w, d: a.d, h: 1.8 };
    }
    const bot = f && this.bots.get(f as AgentId);
    if (bot) return { at: new T.Vector3(bot.root.position.x, 0.7, bot.root.position.z), w: 5.5, d: 5.5, h: 1.8 };
    return { at: new T.Vector3(0, 0.9, 0), w: 18.4, d: 16.4, h: 3.2 };
  }

  private placeCamera(k: number) {
    const { at, w, d, h } = this.target();
    this.yaw += (this.yawTo - this.yaw) * k;
    this.look.lerp(at, k);
    // Half-size of the box as seen from the camera, turned into the distance that fits it.
    const c = Math.abs(Math.cos(this.yaw));
    const s = Math.abs(Math.sin(this.yaw));
    const halfW = (w * c + d * s) / 2;
    const depth = (w * s + d * c) / 2;
    const halfH = depth * Math.sin(this.pitch) + (h / 2) * Math.cos(this.pitch);
    const tan = Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
    const fit = Math.max(halfH / tan, halfW / (tan * this.camera.aspect)) * 1.02 + depth * Math.cos(this.pitch) * 0.55;
    this.distance += (fit - this.distance) * k;
    this.camera.position.set(
      this.look.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance,
      this.look.y + Math.sin(this.pitch) * this.distance,
      this.look.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance,
    );
    this.camera.lookAt(this.look);
  }

  private draw(dt: number) {
    const t = this.still ? 1.5 : this.clock.getElapsed();
    this.spin.forEach((fn) => fn(t));
    this.bots.forEach((b) => b.update(t, dt, this.still));
    for (const { id } of ROOMS) {
      const to = this.busy.has(id) ? 34 + (this.still ? 0 : Math.sin(t * 3) * 6) : 7;
      this.lights[id].intensity += (to - this.lights[id].intensity) * (this.still ? 1 : Math.min(1, dt * 3));
    }
    this.placeCamera(this.still ? 1 : Math.min(1, dt * 4));
    this.renderer.render(this.scene, this.camera);

    const { clientWidth: w, clientHeight: h } = this.canvas;
    const v = new T.Vector3();
    this.hooks.onFrame((id) => {
      const p = this.bots.get(id)!.root.position;
      v.set(p.x, 1.72, p.z).project(this.camera);
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, visible: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 };
    });
  }

  private start() {
    if (this.running || this.raf < 0) return;
    if (this.still) return this.draw(0);
    this.running = true;
    this.clock.reset();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      this.clock.update(now);
      this.draw(Math.min(this.clock.getDelta(), 0.1));
    };
    this.raf = requestAnimationFrame(loop);
  }

  private stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.stop();
    this.raf = -1;
    this.cleanup.forEach((fn) => fn());
    this.scene.traverse((o) => {
      const m = o as T.Mesh;
      m.geometry?.dispose();
      for (const mat of m.material ? [m.material].flat() : []) {
        (mat as T.MeshBasicMaterial).map?.dispose();
        mat.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
