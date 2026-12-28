import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** PixelDew brand guideline colors, plus two dark tints for floors and furniture. */
export const C = {
  bg: "#080012",
  surface: "#141226",
  raised: "#231c40",
  wood: "#3a2d63",
  ink: "#f5f3fa",
  mute: "#a6a2b8",
  mint: "#1ddd78",
  cyan: "#0ecfdf",
  magenta: "#e02cb8",
};

export type Finish = "matte" | "glow";

/**
 * Collects static shapes and merges them by color, so a room full of furniture
 * costs a handful of draw calls on a phone.
 */
export class Builder {
  private parts = new Map<string, T.BufferGeometry[]>();
  private frame = new T.Matrix4();

  /** Everything added inside `fn` is placed relative to (x, y, z) and turned by `ry`. */
  at(x: number, y: number, z: number, ry: number, fn: () => void) {
    const before = this.frame.clone();
    this.frame.multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z));
    fn();
    this.frame.copy(before);
  }

  add(geo: T.BufferGeometry, color: string, x = 0, y = 0, z = 0, finish: Finish = "matte", rot: [number, number, number] = [0, 0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)).setPosition(x, y, z));
    g.applyMatrix4(this.frame);
    const key = `${color}|${finish}`;
    this.parts.set(key, [...(this.parts.get(key) ?? []), g]);
  }

  /** Box standing on y (its bottom), centered on x and z. */
  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, finish: Finish = "matte", r = 0.06) {
    const radius = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    this.add(new RoundedBoxGeometry(w, h, d, 2, radius), color, x, y + h / 2, z, finish);
  }

  cyl(top: number, bottom: number, h: number, color: string, x = 0, y = 0, z = 0, finish: Finish = "matte") {
    this.add(new T.CylinderGeometry(top, bottom, h, 28), color, x, y + h / 2, z, finish);
  }

  ball(r: number, color: string, x = 0, y = 0, z = 0, finish: Finish = "matte") {
    this.add(new T.SphereGeometry(r, 20, 14), color, x, y, z, finish);
  }

  build(): T.Group {
    const group = new T.Group();
    for (const [key, geos] of this.parts) {
      const [color, finish] = key.split("|");
      const merged = mergeGeometries(geos);
      geos.forEach((g) => g.dispose());
      const mesh = new T.Mesh(
        merged,
        finish === "glow" ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 }),
      );
      mesh.castShadow = finish === "matte";
      mesh.receiveShadow = finish === "matte";
      group.add(mesh);
    }
    return group;
  }
}

/** Official Monogram P outline (brand guideline v1.1), as 3D geometry facing +z, 1 unit tall. */
export function monogram() {
  const s = new T.Shape();
  s.moveTo(24, 14);
  s.lineTo(68, 14);
  s.absarc(68, 46, 32, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(46, 78);
  s.lineTo(46, 94);
  s.lineTo(24, 94);
  s.closePath();
  const drop = new T.Path();
  drop.moveTo(66, 26);
  drop.bezierCurveTo(66, 26, 74.4, 36.4, 77.6, 44.4);
  drop.absarc(66, 47.5, 12, -0.26, Math.PI + 0.26, false);
  drop.bezierCurveTo(57.6, 36.4, 66, 26, 66, 26);
  s.holes.push(drop);
  const opts = { depth: 14, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 1.5, bevelSegments: 3, curveSegments: 32 };
  const place = (g: T.BufferGeometry) => {
    g.translate(-62, -64, 0);
    g.scale(0.01, 0.01, 0.01);
    // SVG's y axis points down.
    g.rotateX(Math.PI);
    g.translate(0, 0, 0.14);
    return g;
  };
  const pixel = new T.Shape([new T.Vector2(28, 100), new T.Vector2(42, 100), new T.Vector2(42, 114), new T.Vector2(28, 114)]);
  return { mark: place(new T.ExtrudeGeometry(s, opts)), pixel: place(new T.ExtrudeGeometry(pixel, opts)) };
}

/** Flat text lying on the floor or on a wall. */
export function textPlane(text: string, height: number, color: string, weight = 700) {
  const px = 96;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = `${weight} ${px}px "League Spartan Variable", sans-serif`;
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width) + 16;
  canvas.height = Math.ceil(px * 1.3);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, 8, px);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new T.Mesh(
    new T.PlaneGeometry((height * canvas.width) / canvas.height, height),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.userData.width = (height * canvas.width) / canvas.height;
  return mesh;
}
