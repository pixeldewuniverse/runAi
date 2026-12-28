// 3D objects for the Deck Maker. See render.py for how to turn them into PNGs.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const mat = (color, o = {}) =>
  new T.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.38, ...o });
const mint = mat("#1ddd78");
const cyan = mat("#0ecfdf");
const pink = mat("#e02cb8");
const ivory = mat("#efe9f7");
const plum = mat("#4a2d72", { roughness: 0.45 });
const dark = mat("#1c0e30", { roughness: 0.25 });
const glass = mat("#8fefff", { transparent: true, opacity: 0.45, roughness: 0.08 });

const at = (mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  return mesh;
};
const solid = (geo, m) => Object.assign(new T.Mesh(geo, m), { castShadow: true, receiveShadow: true });
const box = (w, h, d, m, r = 0.08) => solid(new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2.02, h / 2.02, d / 2.02)), m);
const ball = (r, m) => solid(new T.SphereGeometry(r, 48, 48), m);
const cyl = (a, b, h, m) => solid(new T.CylinderGeometry(a, b, h, 64), m);
const ring = (r, t, m, arc = Math.PI * 2) => solid(new T.TorusGeometry(r, t, 24, 96, arc), m);
const lathe = (pts, m) => solid(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 64), m);
const smooth = (pts, n = 48) => new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), false, "centripetal").getPoints(n).map((p) => [Math.max(0, p.x), p.y]);
const group = (...kids) => new T.Group().add(...kids);
/** Flat outline with soft edges; pts are [x, y]. */
const slab = (pts, d, m, bevel = 0.08) => {
  const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 8 });
  g.translate(0, 0, -d / 2);
  return solid(g, m);
};
/** Coin or dial facing the viewer. */
const disc = (r, d, m) => {
  const e = 0.05;
  const g = lathe([[0, -d / 2], [r - e, -d / 2], [r, -d / 2 + e], [r, d / 2 - e], [r - e, d / 2], [0, d / 2]], m);
  g.material = m.clone();
  g.material.side = T.DoubleSide;
  g.rotation.x = Math.PI / 2;
  return group(g);
};
const roundRect = (w, h, r) => {
  const s = new T.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r - 0.55).quadraticCurveTo(x + 0.12, y - 0.05, x + r, y);
  return s;
};
const bubble = (w, h, m, dots) => {
  const g = group(solid(new T.ExtrudeGeometry(roundRect(w, h, 0.38), { depth: 0.28, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 8, curveSegments: 24 }), m));
  for (let i = -1; i <= 1; i++) g.add(at(ball(0.13, dots), i * 0.48, 0, 0.42));
  return g;
};
const star = (r, m, d = 0.25) => {
  const pts = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const k = r / Math.pow(Math.pow(Math.abs(Math.cos(a)), 0.62) + Math.pow(Math.abs(Math.sin(a)), 0.62), 1 / 0.62);
    pts.push([Math.cos(a) * k, Math.sin(a) * k]);
  }
  return slab(pts, d, m, 0.07);
};
const person = (m, s = 1) => {
  const g = group(at(ball(0.42, ivory), 0, 0.75), lathe([...smooth([[0, 0.25], [0.35, 0.2], [0.6, 0], [0.72, -0.35], [0.74, -0.7], [0.66, -0.8]]), [0, -0.8]], m));
  g.children[1].material = Object.assign(m.clone(), { side: T.DoubleSide });
  g.scale.setScalar(s);
  return g;
};

export const scenes = {
  website: () => [
    box(3.6, 2.6, 0.22, plum, 0.16),
    at(box(3.36, 1.98, 0.06, dark), 0, -0.19, 0.11),
    at(ball(0.08, pink), -1.55, 1.05, 0.12), at(ball(0.08, cyan), -1.3, 1.05, 0.12), at(ball(0.08, mint), -1.05, 1.05, 0.12),
    at(box(1.7, 1.02, 0.22, mint), -0.68, 0.18, 0.28),
    at(box(0.98, 1.02, 0.22, cyan), 0.98, 0.18, 0.28),
    at(box(1.7, 0.16, 0.12, ivory), -0.68, -0.6, 0.2), at(box(1.1, 0.16, 0.12, ivory), -0.98, -0.88, 0.2),
    at(box(0.98, 0.34, 0.2, pink, 0.16), 0.98, -0.75, 0.26),
  ],
  hp: () => [
    box(1.7, 3.3, 0.26, plum, 0.22), at(box(1.5, 3.08, 0.06, dark, 0.03), 0, 0, 0.13),
    at(box(1.24, 1.1, 0.22, mint), 0, 0.78, 0.26), at(box(1.24, 0.14, 0.1, ivory), 0, -0.02, 0.2), at(box(0.8, 0.14, 0.1, ivory), -0.22, -0.28, 0.2),
    at(box(0.57, 0.5, 0.18, cyan), -0.335, -0.72, 0.24), at(box(0.57, 0.5, 0.18, pink), 0.335, -0.72, 0.24),
    at(box(0.5, 0.07, 0.06, ivory), 0, -1.36, 0.17),
  ],
  toko: () => {
    const out = [at(box(3, 1.9, 1.6, ivory), 0, -0.35), at(box(3.4, 0.22, 2, plum), 0, -1.4), at(box(1.3, 0.9, 0.1, cyan), -0.6, -0.4, 0.8), at(box(0.75, 1.35, 0.1, plum), 0.85, -0.6, 0.8), at(ball(0.06, mint), 0.62, -0.6, 0.9)];
    for (let i = 0; i < 6; i++) out.push(at(box(0.58, 0.16, 1.15, i % 2 ? ivory : pink), -1.45 + i * 0.58, 0.75, 0.95, 0.5));
    out.push(at(box(1.7, 0.55, 0.2, mint, 0.12), 0, 1.25, 0.35));
    return out;
  },
  chat: () => [at(bubble(2.7, 1.5, mint, ivory), -0.5, 0.75, 0, 0, 0.3, 0.06), at(bubble(1.9, 1.1, plum, cyan), 0.95, -0.85, 0.7, 0, -0.3, -0.06)],
  email: () => [
    box(3.2, 2.1, 0.4, ivory, 0.14),
    at(slab([[-1.42, 0.92], [1.42, 0.92], [0, -0.3]], 0.1, mint, 0.07), 0, 0, 0.24),
    at(ball(0.36, pink), 1.55, 1.02, 0.2),
  ],
  kalender: () => {
    const out = [at(box(3, 2.8, 0.36, ivory, 0.18), 0, -0.1), at(box(3.06, 0.75, 0.42, mint, 0.18), 0, 1.02), at(ring(0.2, 0.06, plum), -0.8, 1.42, 0, 0, 1.57), at(ring(0.2, 0.06, plum), 0.8, 1.42, 0, 0, 1.57)];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out.push(at(box(0.46, 0.4, 0.14, r === 1 && c === 2 ? pink : r === 2 && c > 1 ? cyan : plum, 0.07), -1 + c * 0.67, 0.32 - r * 0.58, 0.2));
    return out;
  },
  jam: () => {
    const face = group(disc(1.4, 0.36, mint), at(disc(1.14, 0.1, ivory), 0, 0, 0.17), at(box(0.14, 0.8, 0.08, dark), 0, 0.34, 0.27), at(box(0.62, 0.14, 0.08, pink), 0.25, 0, 0.29), at(ball(0.13, dark), 0, 0, 0.29));
    return [face, at(ball(0.42, cyan), -0.95, 1.25, -0.05), at(ball(0.42, cyan), 0.95, 1.25, -0.05), at(cyl(0.11, 0.08, 0.7, plum), -0.9, -1.35, 0, 0, 0, -0.5), at(cyl(0.11, 0.08, 0.7, plum), 0.9, -1.35, 0, 0, 0, 0.5)];
  },
  grafik: () => [
    at(box(3.6, 0.22, 1.2, plum), 0, -1.3),
    at(box(0.6, 0.8, 0.6, ivory), -1.25, -0.8), at(box(0.6, 1.4, 0.6, cyan), -0.42, -0.5), at(box(0.6, 2, 0.6, pink), 0.42, -0.2), at(box(0.6, 2.8, 0.6, mint), 1.25, 0.2),
  ],
  uang: () => {
    const out = [];
    for (let i = 0; i < 4; i++) out.push(at(cyl(0.95, 0.95, 0.27, i % 2 ? cyan : mint), 0.75 + (i % 2) * 0.08, -1.2 + i * 0.3, -0.3));
    const coin = group(disc(1.15, 0.3, mint), at(disc(0.86, 0.06, plum), 0, 0, 0.15), at(slab([[0, 0.45], [0.45, 0], [0, -0.45], [-0.45, 0]], 0.08, ivory, 0.05), 0, 0, 0.22));
    out.push(at(coin, -0.75, -0.15, 0.75, 0, 0.25, -0.12));
    return out;
  },
  orang: () => [at(person(plum, 0.9), -1.15, 0.15, -0.6), at(person(cyan, 0.9), 1.15, 0.15, -0.6), at(person(mint, 1.2), 0, 0, 0.3)],
  papan: () => {
    const out = [box(3.6, 2.8, 0.2, plum, 0.16)];
    const cards = [[mint, ivory], [cyan, mint, ivory], [pink]];
    cards.forEach((col, c) => {
      out.push(at(box(1.02, 2.4, 0.08, dark, 0.04), -1.14 + c * 1.14, 0, 0.12));
      col.forEach((m, i) => out.push(at(box(0.84, 0.6, 0.2, m), -1.14 + c * 1.14, 0.8 - i * 0.74, 0.26)));
    });
    return out;
  },
  target: () => [
    disc(1.6, 0.3, pink), at(disc(1.2, 0.12, ivory), 0, 0, 0.17), at(disc(0.8, 0.12, pink), 0, 0, 0.25), at(disc(0.38, 0.12, ivory), 0, 0, 0.33),
    group(at(cyl(0.06, 0.06, 2, plum), 0, 1, 0), at(box(0.5, 0.55, 0.06, mint), 0, 1.9, 0), at(box(0.06, 0.55, 0.5, cyan), 0, 1.9, 0)).translateZ(0.38).rotateZ(-0.7).rotateX(0.95),
  ],
  roket: () => {
    const hull = smooth([[0, 1.9], [0.22, 1.7], [0.5, 1.15], [0.66, 0.5], [0.66, -0.2], [0.5, -0.9]], 80);
    const body = lathe([...hull, [0, -0.9]], ivory);
    const nose = lathe([...hull.filter(([, y]) => y > 1.1).map(([x, y]) => [x && x + 0.03, y + 0.02]), [0, 1.1]], pink);
    for (const m of [body, nose]) m.material = Object.assign(m.material.clone(), { side: T.DoubleSide });
    const fin = [[0, 0.5], [0.62, -0.25], [0.62, -0.85], [0, -0.5]];
    return [group(body, nose, at(ring(0.27, 0.08, plum), 0, 0.45, 0.63), at(ball(0.24, cyan), 0, 0.45, 0.56), at(slab(fin, 0.12, mint), 0.6, -0.35), at(slab(fin, 0.12, mint), -0.6, -0.35, 0, 0, Math.PI), at(box(0.14, 1, 0.5, mint), 0, -0.6, 0.6), at(cyl(0.42, 0.34, 0.25, plum), 0, -1), at(solid(new T.ConeGeometry(0.3, 0.9, 48), pink), 0, -1.55, 0, Math.PI)).rotateZ(-0.45)];
  },
  palet: () => [ivory, pink, cyan, mint].map((m, i) => {
    const card = group(at(box(1.1, 2.9, 0.14, m, 0.07), 0, 1.15), at(box(0.8, 0.12, 0.04, dark), 0, 0.15, 0.08));
    return at(card, -0.2, -1.2, i * 0.18, 0, 0, 0.55 - i * 0.42);
  }),
  cari: () => [group(ring(1.1, 0.19, ivory), at(disc(1.02, 0.1, glass), 0, 0, 0), at(box(0.42, 1.55, 0.42, mint, 0.2), 0, -2.05), at(box(0.3, 0.35, 0.3, plum), 0, -1.35)).rotateZ(0.75)],
  lokasi: () => {
    const pin = lathe(smooth([[0, -1.6], [0.12, -1.45], [0.55, -0.6], [0.98, 0.1], [1.1, 0.6], [1, 1.1], [0.7, 1.45], [0.3, 1.66], [0, 1.7]], 80), pink);
    return [pin, at(disc(0.48, 0.2, ivory), 0, 0.62, 1.02), at(cyl(1.3, 1.4, 0.2, plum), 0, -1.7), at(cyl(0.8, 0.8, 0.08, mint), 0, -1.58)];
  },
  produk: () => [box(2.4, 2, 2.2, mint, 0.1), at(box(2.46, 0.5, 2.26, ivory), 0, 0.95), at(box(0.5, 2.56, 2.32, pink, 0.05), 0, 0.02), at(box(0.6, 0.36, 0.05, ivory), 0.72, -0.62, 1.11)],
  dokumen: () => [
    at(box(2.2, 2.9, 0.14, cyan, 0.07), 0.4, 0.15, -0.35, 0, 0, -0.14), box(2.2, 2.9, 0.16, ivory, 0.08),
    at(box(0.9, 0.24, 0.1, mint), -0.45, 1.02, 0.11),
    ...[0.55, 0.2, -0.15, -0.5].map((y, i) => at(box(i === 3 ? 1 : 1.6, 0.13, 0.08, plum), i === 3 ? -0.3 : 0, y, 0.1)),
    at(box(0.8, 0.34, 0.12, pink, 0.06), 0.4, -1.05, 0.12),
  ],
  centang: () => [disc(1.55, 0.42, mint), at(slab([[-0.78, 0.02], [-0.5, 0.3], [-0.16, -0.06], [0.56, 0.68], [0.84, 0.4], [-0.16, -0.62]], 0.16, ivory, 0.07), 0, -0.02, 0.3)],
  keamanan: () => [at(ring(0.72, 0.17, ivory, Math.PI), 0, 0.75), at(cyl(0.17, 0.17, 0.7, ivory), -0.72, 0.45), at(cyl(0.17, 0.17, 0.7, ivory), 0.72, 0.45), at(box(2.4, 1.9, 0.9, mint, 0.24), 0, -0.6), at(ball(0.24, dark), 0, -0.42, 0.4), at(box(0.2, 0.65, 0.12, dark), 0, -0.75, 0.44)],
  dunia: () => [ball(1.25, cyan), ...[-0.6, 0, 0.6].map((y) => at(ring(Math.sqrt(1.27 ** 2 - y * y), 0.03, ivory), 0, y, 0, Math.PI / 2)), ...[0, 1.05, 2.1].map((a) => at(ring(1.27, 0.03, ivory), 0, 0, 0, 0, a)), at(ring(1.75, 0.07, pink), 0, 0, 0, 1.25, 0.35), at(ball(0.24, mint), 1.45, 0.72, 0.75)],
  kopi: () => {
    const cup = lathe([[0, -0.9], [0.65, -0.9], [0.9, -0.6], [1.1, 0.1], [1.16, 0.8], [1.06, 0.8], [0.98, 0.1], [0, 0.1]], mint);
    cup.material = Object.assign(cup.material.clone(), { side: T.DoubleSide });
    const steam = (x, h) => solid(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0], [0.13, h / 3], [-0.13, (2 * h) / 3], [0, h]].map(([a, y]) => new T.Vector3(x + a, y + 1, 0))), 40, 0.07, 16), ivory);
    return [cup, at(cyl(1.04, 1.04, 0.05, plum), 0, 0.58), at(ring(0.46, 0.13, mint), 1.35, 0.08), at(cyl(1.75, 1.35, 0.16, ivory), 0, -1), steam(-0.35, 0.8), steam(0.3, 1)];
  },
  furnitur: () => {
    const leg = (x, z) => at(cyl(0.09, 0.055, 1.5, ivory), x, -0.85, z, z > 0 ? 0.1 : -0.1, 0, x > 0 ? 0.12 : -0.12);
    return [box(2, 0.3, 1.9, mint, 0.14), at(box(0.14, 1.5, 0.14, ivory), -0.78, 0.85, -0.8), at(box(0.14, 1.5, 0.14, ivory), 0.78, 0.85, -0.8), at(box(2, 0.85, 0.24, mint, 0.12), 0, 1.45, -0.8), leg(-0.75, 0.7), leg(0.75, 0.7), leg(-0.75, -0.7), leg(0.75, -0.7)];
  },
  rumah: () => [
    at(box(2.4, 1.7, 2, ivory), 0, -0.5), at(slab([[-1.55, 0], [1.55, 0], [0, 1.25]], 2.2, pink, 0.1), 0, 0.4),
    at(box(0.36, 0.9, 0.36, plum), 0.85, 1.2, -0.3), at(box(0.62, 1.05, 0.1, mint), 0.45, -0.8, 1), at(box(0.7, 0.6, 0.1, cyan), -0.55, -0.4, 1), at(box(3.2, 0.2, 2.8, plum), 0, -1.4),
  ],
  kilau: () => [star(1.7, mint), at(star(0.75, pink, 0.16), 1.35, 1.2, 0.3), at(star(0.6, cyan, 0.14), -1.3, -1.15, 0.4)],
};

const TURN = { furnitur: 0.5, produk: 0.65, rumah: 0.55, toko: 0.45, grafik: 0.45, kopi: 0.2, orang: 0, roket: 0, palet: 0.1, lokasi: 0, cari: 0.15, kilau: 0.2, uang: 0.15, dunia: 0.3 };

window.renderArt = (name, canvas, size) => {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(size, size, false);
  r.toneMapping = T.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  const s = new T.Scene();
  s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new T.DirectionalLight("#fff", 1.35);
  key.position.set(3, 6, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -4, bottom: -4, right: 4, top: 4 });
  const rim = new T.PointLight("#e02cb8", 26);
  rim.position.set(-4, 1, -2);
  const obj = group(...scenes[name]());
  obj.rotation.y = TURN[name] ?? 0.38;
  s.add(key, rim, obj);

  // Center on the object, then move the camera until it just fills the frame.
  const b = new T.Box3().setFromObject(obj, true);
  obj.position.sub(b.getCenter(new T.Vector3()));
  const cam = new T.PerspectiveCamera(26, 1, 0.1, 60);
  const dir = new T.Vector3(0, 0.2, 1).normalize();
  const pts = [];
  obj.updateMatrixWorld(true);
  obj.traverse((m) => {
    const p = m.geometry?.attributes.position;
    if (p) for (let i = 0; i < p.count; i += 3) pts.push(new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  });
  let d = 4;
  for (; d < 30; d += 0.1) {
    cam.position.copy(dir).multiplyScalar(d);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    if (pts.every((p) => ((q) => Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95)(p.clone().project(cam)))) break;
  }
  r.render(s, cam);
};
window.artNames = Object.keys(scenes);
