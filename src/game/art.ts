import { arsenal, blade, barrel, projectile } from "./arsenal";
import * as T from "three";
import { polar, positions, colors, type Mod, type Battle, type Enemy } from "../lib/tower-game";

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function haloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, v] of [
    [0, 1],
    [0.18, 0.56],
    [0.42, 0.21],
    [0.7, 0.055],
    [1, 0],
  ] as const)
    g.addColorStop(t, "rgba(255,255,255," + v + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
 feature/eternal-tower
function brushedMetal() {
  const data = new Uint8Array(128 * 128 * 4),
    random = randomSource(711);
  for (let row = 0; row < 128; row++) {
    const grain = random() < 0.06 ? 36 : 0;
    for (let col = 0; col < 128; col++) {
      const tone = 251 - grain - random() * 17;
      data.set([tone, tone, tone, 255], 4 * (row * 128 + col));
    }
  }
  const tex = new T.DataTexture(data, 128, 128);
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;

// Unit triangle: an instance matrix maps it onto any three points of a wing membrane.
function webGeometry() {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g.setAttribute("normal", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  return g;
}
// Veins fan out from the bone corner and the skin darkens toward the worn trailing edge.
function membraneTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!,
    rnd = randomSource(97);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.1)";
    ctx.beginPath();
    ctx.arc(rnd() * 64, rnd() * 64, 1 + rnd() * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const edge = ctx.createLinearGradient(0, 64, 40, 24);
  edge.addColorStop(0, "rgba(0,0,0,.2)");
  edge.addColorStop(0.45, "rgba(0,0,0,0)");
  edge.addColorStop(1, "rgba(0,0,0,.34)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = "rgba(0,0,0,.3)";
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * (Math.PI / 2),
      l = 30 + rnd() * 30;
    ctx.lineWidth = 0.6 + rnd() * 0.8;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.quadraticCurveTo(
      Math.cos(a) * l * 0.5 + rnd() * 5,
      64 - Math.sin(a) * l * 0.5 - rnd() * 5,
      Math.cos(a) * l,
      64 - Math.sin(a) * l,
    );
    ctx.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
 main
  return tex;
}
const geo = () => ({
  blade: blade(),
  barrel: barrel(),
  orb: new T.SphereGeometry(1, 14, 10),
  box: new T.BoxGeometry(),
  stone: new T.DodecahedronGeometry(1),
  rock: new T.IcosahedronGeometry(1),
  gem: new T.OctahedronGeometry(1),
  cone: new T.ConeGeometry(1, 1, 7),
  pillar: new T.CylinderGeometry(1, 1, 1, 10),
  taper: new T.CylinderGeometry(0.73, 1, 1, 10),
  ring: new T.TorusGeometry(1, 0.019, 5, 48),
  plane: new T.PlaneGeometry(),
  web: webGeometry(),
});
type Shape = keyof ReturnType<typeof geo>;
 feature/eternal-tower
type Finish = "metal" | "matte" | "lit" | "glow" | "shade";

type Finish = "matte" | "lit" | "glow" | "shade" | "skin";
 main
const capacities = {
  blade: 128,
  barrel: 8,
  orb: 64,
  box: 4600,
  stone: 2200,
  rock: 3500,
  gem: 3200,
  cone: 5000,
  pillar: 700,
  taper: 2600,
  ring: 140,
  plane: 1600,
  web: 7000,
};
// Static scenery and moving parts use separate batches. No scene graph per creature.
export class Batch {
  shapes = geo();
  batches = new Map<string, T.InstancedMesh>();
  private dummy = new T.Object3D();
  private color = new T.Color();
  private matrix = new T.Matrix4();
  private texture = haloTexture();
  private membrane = membraneTexture();
  private materials = {
 feature/eternal-tower
    metal: new T.MeshStandardMaterial({
      map: brushedMetal(),
      metalness: 0.55,
      roughness: 0.32,
      side: T.DoubleSide,

    skin: new T.MeshStandardMaterial({
      flatShading: true,
      roughness: 0.6,
      side: T.DoubleSide,
      map: this.membrane,
 main
    }),
    matte: new T.MeshStandardMaterial({ flatShading: true, roughness: 0.86 }),
    lit: new T.MeshBasicMaterial(),
    glow: new T.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    shade: new T.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    }),
  };
  constructor(
    private scene: T.Scene,
    private fixed = false,
  ) {}
  private slot(s: Shape, f: Finish) {
    const key = s + f;
    let mesh = this.batches.get(key);
    if (!mesh) {
      const solid = f === "matte" || f === "skin";
      mesh = new T.InstancedMesh(this.shapes[s], this.materials[f], capacities[s]);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = solid && s !== "rock";
      mesh.receiveShadow = solid;
      if (!this.fixed) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      if (f === "glow") mesh.renderOrder = 2;
      this.batches.set(key, mesh);
      this.scene.add(mesh);
    }
    return mesh.count < mesh.instanceMatrix.count ? mesh : null;
  }
  private add(mesh: T.InstancedMesh, c: number) {
    mesh.setMatrixAt(mesh.count, this.matrix);
    mesh.setColorAt(mesh.count++, this.color.setHex(c));
  }
  // Stretches a unit-height shape from one joint to the next: the bones of a rig.
  limb(
    s: Shape,
    c: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    r: number,
    f: Finish = "matte",
  ) {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      len = Math.hypot(dx, dy, dz);
    const mesh = len > 1e-5 ? this.slot(s, f) : null;
    if (!mesh) return;
    const up = Math.abs(dy) > len * 0.99;
    let px = up ? 0 : -dz,
      py = up ? dz : 0,
      pz = up ? -dy : dx;
    const pl = r / Math.hypot(px, py, pz);
    px *= pl;
    py *= pl;
    pz *= pl;
    const qx = (py * dz - pz * dy) / len,
      qy = (pz * dx - px * dz) / len,
      qz = (px * dy - py * dx) / len;
    this.matrix.set(
      px,
      dx,
      qx,
      (ax + bx) / 2,
      py,
      dy,
      qy,
      (ay + by) / 2,
      pz,
      dz,
      qz,
      (az + bz) / 2,
      0,
      0,
      0,
      1,
    );
    this.add(mesh, c);
  }
  // A membrane panel spanning three joints.
  tri(
    c: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
  ) {
    const mesh = this.slot("web", "skin");
    if (!mesh) return;
    const ux = bx - ax,
      uy = by - ay,
      uz = bz - az,
      vx = cx - ax,
      vy = cy - ay,
      vz = cz - az;
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-9) return;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    this.matrix.set(ux, vx, nx, ax, uy, vy, ny, ay, uz, vz, nz, az, 0, 0, 0, 1);
    this.add(mesh, c);
  }
  put(
    s: Shape,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    ry = 0,
    rx = 0,
    rz = 0,
    f: Finish = "matte",
  ) {
feature/eternal-tower
    const key = s + f;
    let mesh = this.batches.get(key);
    if (!mesh) {
      mesh = new T.InstancedMesh(this.shapes[s], this.materials[f], capacities[s]);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = (f === "metal" || f === "matte") && s !== "rock";
      mesh.receiveShadow = f === "metal" || f === "matte";
      if (!this.fixed) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      if (f === "glow") mesh.renderOrder = 2;
      this.batches.set(key, mesh);
      this.scene.add(mesh);
    }
    if (mesh.count >= mesh.instanceMatrix.count) return;
=======
    const mesh = this.slot(s, f);
    if (!mesh) return;
 main
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(rx, ry, rz, "YXZ");
    this.dummy.scale.set(w, h, d);
    this.dummy.updateMatrix();
    this.matrix.copy(this.dummy.matrix);
    this.add(mesh, c);
  }
  glow(x: number, y: number, z: number, c: number, size: number) {
    this.put("plane", c, x, y, z, size, size, 1, 0, -0.88, 0, "glow");
  }
  shadow(x: number, z: number, size: number, y = 0.042) {
    this.put("plane", 0x000718, x, y, z, size, size * 0.83, 1, 0, -Math.PI / 2, 0, "shade");
  }
  reset() {
    for (const m of this.batches.values()) m.count = 0;
  }
  flush() {
    for (const m of this.batches.values())
      for (const a of [m.instanceMatrix, m.instanceColor])
        if (a) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, m.count * a.itemSize);
          a.needsUpdate = true;
        }
  }
  dispose() {
    for (const m of this.batches.values()) m.dispose();
    for (const g of Object.values(this.shapes)) g.dispose();
    for (const m of Object.values(this.materials)) m.dispose();
    this.materials.metal.map?.dispose();
    this.texture.dispose();
    this.membrane.dispose();
  }
}
const gold = 0xe6a14b,
  brass = 0x97603a,
  steel = 0x465674,
  slate = 0x25324d,
  stone = 0x8590a5,
  light = 0xb6c4cf,
  cyan = 0x50ffff;
const tau = Math.PI * 2;
// Ground detail is painted once in arena coordinates, independent of camera resolution.
export function ground(scene: T.Scene) {
  const rnd = randomSource(23),
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2048 / 48, 2048 / 48);
  ctx.translate(24, 24);
  ctx.fillStyle = "#315252";
  ctx.fillRect(-24, -24, 48, 48);
  function spot(x: number, z: number, r: number, col: string) {
    const gradient = ctx.createRadialGradient(x, z, 0, x, z, r);
    gradient.addColorStop(0, col);
    gradient.addColorStop(1, "transparent");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 1500; i++)
    spot(
      rnd() * 46 - 23,
      rnd() * 42 - 21,
      rnd() * 2.9 + 0.3,
      ["#66955988", "#46797288", "#142c47b0", "#75804170", "#27564299"][i % 5]!,
    );
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    for (let j = 0; j < 16; j++) spot(0, 3 + j * 0.7, 1.6, "#82726494");
    for (let j = 0; j < 16; j++)
      for (let k = -1; k < 2; k++) {
        if (rnd() < 0.18) continue;
        ctx.save();
        ctx.translate(k * 0.66 + rnd() * 0.09, 3.35 + j * 0.72 + (k === 0 ? 0.24 : 0));
        ctx.rotate((rnd() - 0.5) * 0.32);
        const w = 0.22 + rnd() * 0.09,
          h = 0.21 + rnd() * 0.13;
        ctx.beginPath();
        ctx.moveTo(-w + 0.08, -h);
        ctx.lineTo(w - 0.09, -h);
        ctx.lineTo(w, -h + 0.1);
        ctx.lineTo(w, h - 0.06);
        ctx.lineTo(w - 0.08, h);
        ctx.lineTo(-w, h - 0.03);
        ctx.lineTo(-w - 0.02, -h + 0.1);
        ctx.closePath();
        ctx.lineWidth = 0.065;
        ctx.strokeStyle = "#232d39aa";
        ctx.stroke();
        ctx.fillStyle = ["#80807a", "#777979", "#79796e", "#89887f", "#6d7275"][
          Math.floor(rnd() * 5)
        ]!;
        ctx.fill();
        ctx.fillStyle = "#d8cfae70";
        ctx.fillRect(-w + 0.08, -h, w * 1.4, 0.045);
        ctx.restore();
      }
    ctx.restore();
  }
  for (let i = 0; i < 72000; i++) {
    const x = rnd() * 40 - 20,
      z = rnd() * 32 - 16;
    ctx.fillStyle = ["#101b2d24", "#efe9911c", "#193f3938", "#2439492b", "#9ac49b23"][i % 5]!;
    ctx.beginPath();
    ctx.moveTo(x, z);
    ctx.lineTo(x + rnd() * 0.25, z - 0.025);
    ctx.lineTo(x + 0.05, z - rnd() * 0.19);
    ctx.fill();
  }
  for (let i = 0; i < 8; i++) {
    const { x, z } = polar(((i + 0.5) * Math.PI) / 4, 10.8);
    spot(x, z, 3, "#071727ef");
  }
  spot(0, 0, 4, "#051127");
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new T.PlaneGeometry(48, 48, 96, 96);
  geo.rotateX(-Math.PI / 2);
  const a = geo.attributes["position"]!;
  for (let i = 0; i < a.count; i++) {
    const r = Math.hypot(a.getX(i), a.getZ(i));
    a.setY(i, rnd() * 0.035 + Math.max(0, r - 12) * (0.09 + 0.5 * rnd()));
  }
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, flatShading: true }));
  m.receiveShadow = true;
  scene.add(m);
  return () => {
    tex.dispose();
    geo.dispose();
    m.material.dispose();
  };
}
export function landscape(b: Batch) {
  const rnd = randomSource(781);
  const put = b.put.bind(b);
  const flames: { x: number; y: number; z: number }[] = [];
  function torch(x: number, z: number, y: number) {
    put("pillar", slate, x, y - 0.41, z, 0.135, 0.8, 0.135);
    put("taper", brass, x, y - 0.11, z, 0.26, 0.21, 0.26, 0, Math.PI);
    put("pillar", gold, x, y, z, 0.26, 0.08, 0.26);
    b.glow(x, y + 0.28, z, 0xff6b15, 2.4);
    put("plane", 0xff8b29, x, 0.06, z, 3.3, 3.3, 1, 0, -Math.PI / 2, 0, "glow");
    flames.push({ x, y, z });
  }
  function tree(x: number, z: number, s: number) {
    const tone = rnd(),
      a = rnd() * tau;
    const palette =
      tone < 0.3
        ? [0x143443, 0x195351, 0x2a6b5c, 0x437b62]
        : tone < 0.8
          ? [0x152e42, 0x1b4350, 0x215e60, 0x3c7671]
          : [0x212c48, 0x303d58, 0x455877, 0x58748a];
    b.shadow(x, z, 3 * s);
    put("pillar", 0x422f35, x, 0.5 * s, z, 0.135 * s, s, 0.135 * s);
    for (let i = 0; i < 4; i++) {
      const r = s * (0.89 - i * 0.145);
      put("cone", palette[i]!, x, s * (1.12 + i * 0.54), z, r, s * (1.42 - i * 0.05), r, a + i);
      if (i < 3)
        for (let j = 0; j < 3; j++) {
          const p = polar((j * tau) / 3 + a + i, r * 0.65);
          put(
            "cone",
            palette[i]!,
            x + p.x,
            s * (0.88 + i * 0.54),
            z + p.z,
            r * 0.41,
            s * 0.83,
            r * 0.41,
            a + j,
            -p.z * 0.38,
            p.x * 0.38,
          );
        }
    }
  }
  for (let i = 0; i < 620; i++) {
    const a = rnd() * tau,
      r = 12.7 + rnd() * 10.4;
    const { x, z } = polar(a, r);
    if (Math.abs(z) > 17) continue;
    const s = 0.5 + rnd() * 1.3;
    if (i % 3 === 0) tree(x, z, s);
    else
      put(
        "rock",
        [0x263752, 0x465575, 0x34455f, 0x222f41][i % 4]!,
        x,
        0.12,
        z,
        s,
        s * (r - 11) * 0.3,
        s,
        a,
      );
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8,
      { x, z } = polar(a, 11.75);
    for (let j = 0; j < 17; j++) {
      const u = x + rnd() * 3 - 1.5,
        v = z + rnd() * 3 - 1.5,
        s = 0.3 + rnd() * 0.9;
      b.shadow(u, v, s * 3);
      put("rock", j % 2 ? 0x3f5265 : 0x4f5d6b, u, 0.32, v, s, s * 0.81, s, a + j);
      if (j % 2) put("stone", 0x436346, u, s * 0.65, v, s * 0.88, s * 0.33, s * 0.9, a + j);
    }
    for (let j = -1; j < 2; j++)
      tree(x + j * 1.6 * Math.cos(a), z - j * 1.6 * Math.sin(a), 0.9 + rnd() * 0.68);
    const p = polar(a, 9.7);
    for (let j = -1; j < 2; j++) {
      const u = p.x + j * 0.85 * Math.cos(a),
        v = p.z - j * 0.85 * Math.sin(a);
      const n = 1 + Math.floor(rnd() * 3);
      put("box", slate, u, 0.18, v, 0.94, 0.36, 0.96, a);
      for (let k = 0; k < n; k++)
        put(
          "box",
          k % 2 ? 0x657486 : 0x556078,
          u,
          0.58 + 0.43 * k,
          v,
          0.78,
          0.41,
          0.79,
          a + 0.08 * rnd(),
        );
      put("box", 0x89929a, u, 0.44 + 0.43 * n, v, 0.9, 0.16, 0.95, a);
      if (j === 0) torch(u, v, 0.9 + 0.43 * n);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      p = polar(a, 12);
    for (const side of [-1, 1]) {
      const x = p.x + Math.cos(a) * side * 1.6,
        z = p.z - Math.sin(a) * side * 1.6;
      const h = side === 1 || i % 2 === 0 ? 3.1 : 1.4;
      b.shadow(x, z, 3);
      for (const [y, w, t, c] of [
        [0.24, 1.3, 0.48, slate],
        [0.59, 1.12, 0.22, stone],
        [h / 2, 0.85, h, 0x687387],
        [h - 0.4, 1, 0.16, brass],
        [h, 1.18, 0.38, stone],
        [h + 0.28, 1, 0.22, slate],
      ] as const)
        put("box", c, x, y, z, w, t, w, a);
      if (h > 3) put("gem", 0x4c8098, x, h + 0.65, z, 0.31, 0.68, 0.31, a);
      if (i % 2 === 0)
        for (let k = 1; k <= 4; k++) {
          const t = (k * Math.PI) / 9,
            dx = side * 1.6 * Math.cos(t);
          put(
            "box",
            k === 4 ? brass : stone,
            p.x + Math.cos(a) * dx,
            2.96 + Math.sin(t) * 1.6,
            p.z - Math.sin(a) * dx,
            0.68,
            0.54,
            0.77,
            a,
            0,
            side * t,
          );
        }
    }
  }
  for (let i = 0; i < 1240; i++) {
    const a = rnd() * tau,
      r = 3.4 + rnd() * 10.6;
    if (Math.abs(Math.sin(a * 4)) * r < 4.1 && rnd() > 0.08) continue;
    const { x, z } = polar(a, r),
      s = 0.045 + rnd() ** 3 * 0.24;
    if (i % 4 === 0) {
      put("rock", i % 8 ? 0x939086 : 0x546272, x, 0.045, z, s, s * 0.58, s * 0.86, a);
    } else if (i % 9 === 0) {
      put("stone", i % 2 ? 0x51744c : 0x256257, x, 0.09, z, s * 2, s * 1.4, s * 2, a);
      if (i % 3 === 0)
        for (let j = 0; j < 3; j++)
          put(
            "gem",
            i % 2 ? 0xe1b056 : 0x9e9acd,
            x + rnd() * 0.25,
            0.12 + s,
            z + rnd() * 0.25,
            0.055,
            0.086,
            0.055,
          );
    } else {
      for (let j = -1; j < 2; j++)
        put(
          "cone",
          [0x67944d, 0x347755, 0x81a45b, 0x416b54][i % 4]!,
          x + j * 0.06,
          s * 0.58,
          z,
          s * 0.3,
          s * 1.37,
          s * 0.26,
          a,
          0,
          j * 0.48,
        );
    }
  }
  // Carved foundation, socket plinths and concentric brass inlay
  b.shadow(0, 0, 9);
  put("pillar", slate, 0, 0.075, 0, 3.02, 0.14, 3.02, 0);
  for (let i = 0; i < 40; i++) {
    const a = (tau * i) / 40,
      p = polar(a, 2.85);
    put("box", i % 2 ? 0x737d89 : 0x606c82, p.x, 0.14, p.z, 0.433, 0.2, 0.61, a);
    const q = polar(a, 2.17);
    put("box", i % 5 ? brass : gold, q.x, 0.18, q.z, 0.048, 0.045, i % 5 ? 0.15 : 0.33, a);
  }
  for (const r of [1.81, 2.38, 2.63, 3.09])
    put(
      "ring",
      r === 1.81 ? cyan : gold,
      0,
      0.23,
      0,
      r,
      r,
      0.9,
      0,
      Math.PI / 2,
      0,
      r === 1.81 ? "lit" : "matte",
    );
  for (const { x, z } of positions) {
    put("pillar", brass, x, 0.26, z, 0.58, 0.18, 0.58);
    put("pillar", slate, x, 0.37, z, 0.49, 0.1, 0.49);
    put("ring", cyan, x, 0.43, z, 0.38, 0.38, 1, 0, Math.PI / 2, 0, "lit");
    put("gem", cyan, x, 0.51, z, 0.13, 0.24, 0.13, 0, 0, 0, "lit");
    b.glow(x, 0.55, z, 0x00caff, 0.95);
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = i * 1.97,
        z = j * 1.97;
      // Accent lights on the outside of the platform.
      torch(x * 1.22, z * 1.22, 0.84);
    }
  b.flush();
  return flames;
}
export function citadel(b: Batch, g: Battle, t: number, detail: number) {
  const put = b.put.bind(b),
    stage = g.stage;
  const top = 3.35 + stage * 0.135;
  b.shadow(0, 0, 5, 0.28);
  for (const [y, r, h, c] of [
    [0.32, 1.66, 0.31, slate],
    [0.53, 1.54, 0.18, light],
    [0.71, 1.38, 0.25, steel],
    [0.86, 1.34, 0.115, gold],
    [top - 0.52, 1.19, 0.16, brass],
    [top - 0.38, 1.31, 0.18, steel],
    [top - 0.21, 1.36, 0.14, gold],
    [top - 0.1, 1.28, 0.13, slate],
    [top, 0.77, 0.22, brass],
    [top + 0.15, 0.66, 0.15, steel],
  ] as const)
    put("pillar", c, 0, y, 0, r, h, r);
  put("taper", 0x75869d, 0, (top + 0.35) / 2, 0, 1.22, top - 1, 1.22);
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10,
      p = polar(a, 1.13),
      q = polar(a, 1.23),
      w = polar(a + 0.314, 1.08);
    put("box", i % 2 ? steel : light, p.x, (top + 0.35) / 2, p.z, 0.27, top - 0.88, 0.32, a, -0.09);
    put("box", gold, q.x, 1.12, q.z, 0.32, 0.16, 0.31, a);
    put("box", slate, w.x, 1.93, w.z, 0.31, 1.25, 0.15, a);
    put("box", cyan, w.x * 1.08, 1.97, w.z * 1.08, 0.085, 0.84, 0.06, a, 0, 0, "lit");
    put("box", stone, p.x, top + 0.085, p.z, 0.49, 0.5, 0.41, a);
    put("box", gold, p.x, top + 0.36, p.z, 0.52, 0.1, 0.45, a);
    if (i % 2 === 0) {
      const h = 0.7 + 0.08 * stage;
      put("cone", 0x1a5275, p.x, top + 0.4 + h / 2, p.z, 0.34, h, 0.34, a);
      put("gem", gold, p.x, top + 0.42 + h, p.z, 0.09, 0.21, 0.09);
    }
  }
  for (let j = 0; j < 4; j++) {
    const a = (j * tau) / 4 + 0.785,
      p = polar(a, 1.44),
      h = 1.65 + stage * 0.2;
    put("taper", steel, p.x, h / 2 + 0.34, p.z, 0.4, h, 0.4, a);
    put("pillar", light, p.x, h + 0.34, p.z, 0.39, 0.21, 0.39, a);
    put("pillar", gold, p.x, h + 0.49, p.z, 0.42, 0.1, 0.42, a);
    put("cone", 0x22618b, p.x, h + 0.92, p.z, 0.53, 0.78, 0.53, a);
    put("gem", gold, p.x, h + 1.34, p.z, 0.11, 0.23, 0.11);
  }
  const y = top + 1.11 + Math.sin(t * 2.3) * 0.095;
  put("gem", 0x02b7ff, 0, y, 0, 0.53, 1.08, 0.53, t);
  put("gem", 0x66ffff, 0, y, 0.012, 0.43, 1.15, 0.43, t + 0.8, 0, 0, "lit");
  put("gem", 0xeaffff, 0, y, 0.038, 0.24, 0.91, 0.24, t + 0.5, 0, 0, "lit");
  for (let i = 0; i < 2; i++)
    put(
      "ring",
      i ? gold : cyan,
      0,
      y - 0.21 + i * 0.31,
      0,
      0.84,
      0.84,
      1,
      t + i * 3.14,
      1.16,
      0,
      i ? "matte" : "lit",
    );
  b.glow(
    0,
    y + 0.16,
    0.23,
    g.health < 25 ? colors.red : 0x00dfff,
    1.35 + g.energy * 0.011 + Math.max(0, 0.17 - g.core.fired) * 5,
  );
  if (stage >= 2)
    for (let j = 0; j < stage; j++) {
      const p = polar(t * 0.32 + (j * tau) / stage, 1.64);
      put("gem", cyan, p.x, top + 0.8, p.z, 0.095, 0.24, 0.095, t, 0, 0, "lit");
    }
  if (g.shield > 0)
    for (let i = 0; i < 3; i++)
      put("ring", 0x5fe6ff, 0, 1.05 + i * 0.48, 0, 2.12, 2.12, 0.8, t, 1.54, 0, "lit");
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10 + 0.314,
      q = polar(a, 1.17);
    put("ring", gold, q.x, 2.36, q.z, 0.165, 0.25, 2, a, 0, 0, "metal");
    const u = polar(a + t * 0.38, 1.35);
    put("box", gold, u.x, top - 0.23, u.z, 0.22, 0.16, 0.18, a + t * 0.38, 0, 0, "metal");
  }
  arsenal(b, g, t, detail);
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => {
  t = clamp01(t);
  return t * t * (3 - 2 * t);
};
const tone = (c: number, f: number) =>
  (Math.min(255, Math.round(((c >> 16) & 255) * f)) << 16) |
  (Math.min(255, Math.round(((c >> 8) & 255) * f)) << 8) |
  Math.min(255, Math.round((c & 255) * f));
// Wings are visual only: they read combat state and never write it.
type Wing = {
  fingers: number;
  reach: number;
  skin?: number;
  torn?: boolean;
  spikes?: boolean;
  runes?: number;
  plated?: boolean;
};
const wingStyles: Partial<Record<Enemy["kind"], Wing>> = {
  wing: { fingers: 3, reach: 1.2 },
  elite: { fingers: 4, reach: 1.25, skin: 0x8a1c40, torn: true, spikes: true },
  boss: { fingers: 5, reach: 1.3, skin: 0x6a45d8, spikes: true, runes: 0xc98bff },
  titan: { fingers: 5, reach: 1.35, skin: 0xa2362a, spikes: true, runes: 0xffb347, plated: true },
};
// One flight beat: preparation, downstroke, controlled recovery, short glide.
function beat(u: number) {
  u -= Math.floor(u);
  if (u < 0.12) return mix(0.4, 0.82, smooth(u / 0.12));
  if (u < 0.38) return mix(0.82, -0.55, smooth((u - 0.12) / 0.26));
  if (u < 0.74) return mix(-0.55, 0.34, smooth((u - 0.38) / 0.36));
  return mix(0.34, 0.4, (u - 0.74) / 0.26);
}
// Joint slots: 0 shoulder, 1 elbow, 2 wrist, 3+2i knuckle, 4+2i fingertip, 13 hip, 14+ scratch.
const J = new Float32Array(3 * 22),
  Q = new Float32Array(3 * 14);
function blend(d: number, i: number, j: number, t: number) {
  for (let k = 0; k < 3; k++) J[d * 3 + k] = mix(J[i * 3 + k]!, J[j * 3 + k]!, t);
}
function wings(
  b: Batch,
  e: Enemy,
  w: Wing,
  time: number,
  cycle: number,
  s: number,
  skin: number,
  claw: number,
  place: (i: number, u: number, v: number, w: number) => void,
) {
  const n = w.fingers,
    R = w.reach,
    flying = e.kind === "wing";
  const ph = e.id * 1.7,
    breath = Math.sin(time * 1.7 + ph),
    twitch = Math.max(0, Math.sin(time * 0.83 + ph * 3)) ** 24;
  const since = 1.4 - e.attack,
    striking = e.state === "attack",
    wind = e.state === "windup" ? smooth(1 - e.attack / 0.35) : 0,
    relax = striking ? smooth((since - 0.2) / 0.55) : 1,
    casting = !w.runes ? 0 : e.cast < 0.6 ? smooth(1 - e.cast / 0.6) : smooth((e.cast - 3.6) / 0.4),
    hurt = clamp01(e.hit / 0.105),
    stun = e.stun > 0 ? 0.8 : 0,
    moving = e.state === "march" || e.state === "hit",
    drive = e.kind === "elite" ? 1 : 0.35 + (e.phase - 1) * 0.4;
  let spread = flying
    ? 1 - 0.38 * Math.sin(Math.PI * clamp01((cycle - 0.38) / 0.36))
    : moving
      ? 0.3 + 0.14 * drive + 0.03 * breath
      : 0.2 + 0.025 * breath + 0.07 * twitch;
  if (striking) spread = mix(1, spread, relax);
  spread = mix(mix(spread, 1, Math.max(wind, casting)), 0.45, stun) * (1 - 0.22 * hurt);
  const sweep = 0.4 * hurt;
  // d runs from shoulder (0) to fingertip (1): outer joints lag, so the wing flexes like skin.
  const lift = (d: number) => {
    let v = flying
      ? beat(cycle - 0.16 * d)
      : moving
        ? 0.34 + (0.05 + 0.1 * drive) * Math.sin(time * 8 + e.id * 3 - 1.3 * d)
        : 0.3 + 0.035 * breath + 0.05 * twitch * d;
    if (striking) v = mix(mix(0.95, -0.45, smooth((since - 0.07 * d) / 0.16)), v, relax);
    v = mix(v, 0.95, wind);
    v = mix(v, 0.72 + 0.05 * Math.sin(time * 42 + d * 3), casting);
    v = mix(v, -0.22, stun);
    return v + (0.11 * hurt + 0.05 * stun) * Math.sin(time * (hurt ? 95 : 31) + ph + d * 2);
  };
  const r = 0.05 * s * Math.sqrt(R),
    arm = tone(skin, 0.86),
    joint = tone(claw, 0.78);
  const seg = (shape: Shape, c: number, i: number, j: number, t: number, f?: Finish) =>
    b.limb(
      shape,
      c,
      J[i * 3]!,
      J[i * 3 + 1]!,
      J[i * 3 + 2]!,
      J[j * 3]!,
      J[j * 3 + 1]!,
      J[j * 3 + 2]!,
      t,
      f,
    );
  const ball = (i: number, c: number, t: number) =>
    b.put("rock", c, J[i * 3]!, J[i * 3 + 1]!, J[i * 3 + 2]!, t, t, t, i + ph);
  const web = (c: number, i: number, j: number, k: number) =>
    b.tri(
      c,
      J[i * 3]!,
      J[i * 3 + 1]!,
      J[i * 3 + 2]!,
      J[j * 3]!,
      J[j * 3 + 1]!,
      J[j * 3 + 2]!,
      J[k * 3]!,
      J[k * 3 + 1]!,
      J[k * 3 + 2]!,
    );
  for (const side of [-1, 1]) {
    const go = (dst: number, src: number, len: number, ang: number, d: number) => {
      const l = lift(d),
        out = Math.cos(ang) * len * R;
      const o = (Q[dst * 3] = Q[src * 3]! + out * Math.cos(l)),
        v = (Q[dst * 3 + 1] = Q[src * 3 + 1]! + out * Math.sin(l)),
        f = (Q[dst * 3 + 2] = Q[src * 3 + 2]! + Math.sin(ang) * len * R);
      place(dst, side * o, v, f);
    };
    Q[0] = 0.2;
    Q[1] = 0.76;
    Q[2] = -0.16;
    place(0, side * 0.2, 0.76, -0.16);
    place(13, side * 0.15, 0.5, -0.4);
    go(1, 0, 0.36, mix(-1.25, 0.35, spread), 0);
    go(2, 1, 0.44, mix(1.05, 0.02, spread), 0.35);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        ang = mix(-1.35 - 0.22 * t, 0.32 - 2 * t, spread) - sweep * (0.3 + 0.6 * t),
        len = 0.74 - 0.3 * t ** 1.5;
      go(3 + 2 * i, 2, len * 0.55, ang, 0.6 + 0.15 * t);
      go(4 + 2 * i, 3 + 2 * i, len * 0.45, ang - 0.25, 0.85 + 0.15 * t);
    }
    // Membrane first: leading edge, a scalloped panel per finger gap, then the trailing sail to the hip.
    const inner = tone(skin, 0.52),
      mid = tone(skin, 0.7),
      outer = tone(skin, 0.9);
    web(inner, 0, 1, 2);
    for (let i = 0; i < n - 1; i++) {
      const k = 3 + 2 * i,
        shade = i % 2 ? 0.88 : 1;
      blend(18, k + 1, k + 3, 0.5);
      blend(18, 18, 2, w.torn ? 0.26 + 0.13 * ((i * 7 + e.id) % 3) : 0.15);
      web(tone(inner, shade), 2, k, k + 2);
      web(tone(mid, shade), k, 18, k + 2);
      web(tone(outer, shade), k, k + 1, 18);
      web(tone(outer, shade * 0.93), k + 2, 18, k + 3);
      if (w.runes) {
        blend(19, k, k + 1, 0.3);
        blend(20, k + 2, k + 3, 0.3);
        seg(
          "pillar",
          tone(w.runes, 0.6 + 0.4 * Math.sin(time * 3 - i * 0.9)),
          19,
          20,
          r * 0.17,
          "lit",
        );
      }
    }
    const last = 1 + 2 * n;
    blend(18, last + 1, 13, 0.5);
    blend(18, 18, 1, w.torn ? 0.34 : 0.2);
    web(inner, 2, last, 1);
    web(mid, 1, last, 18);
    web(outer, last, last + 1, 18);
    web(mid, 1, 18, 13);
    web(inner, 0, 1, 13);
    // Skeleton: muscular root, tapering arm, jointed fingers ending in claws.
    ball(0, skin, r * 2.3);
    seg("taper", arm, 0, 1, r);
    seg("taper", arm, 1, 2, r * 0.8);
    ball(1, joint, r * 1.2);
    ball(2, joint, r * 1.05);
    for (let i = 0; i < n; i++) {
      const k = 3 + 2 * i;
      seg("taper", arm, 2, k, r * 0.52);
      seg("cone", i ? arm : claw, k, k + 1, r * 0.42);
      if (w.spikes) ball(k, joint, r * 0.55);
    }
    place(14, side * (Q[6]! + 0.03), Q[7]! + 0.07 * R, Q[8]! + 0.2 * R);
    seg("cone", claw, 2, 14, r * 0.55);
    if (w.spikes) {
      place(15, side * (Q[3]! + 0.03), Q[4]! + 0.12 * R, Q[5]! - 0.2 * R);
      seg("cone", claw, 1, 15, r * 0.62);
    }
    if (w.plated) {
      blend(16, 0, 1, 0.12);
      blend(17, 0, 1, 0.88);
      seg("box", gold, 16, 17, r * 2.7);
      blend(16, 1, 2, 0.2);
      blend(17, 1, 2, 0.8);
      seg("box", brass, 16, 17, r * 2.3);
    }
  }
}
export function creature(b: Batch, e: Enemy, time: number) {
  const { size: s, kind: k } = e;
  const distance = Math.hypot(e.x, e.z) || 1;
  const lunge =
    e.state === "windup"
      ? -0.2 * (1 - e.attack / 0.35)
      : e.state === "attack"
        ? 0.22 * Math.max(0, 1 - ((k === "archer" || k === "summoner" ? 2 : 1.4) - e.attack) * 4)
        : 0;
  const x = e.x * (1 + (Math.max(0, e.hit) * 7 * e.kick - lunge) / distance),
    z = e.z * (1 + (Math.max(0, e.hit) * 7 * e.kick - lunge) / distance);
  if (e.shock > 0)
    for (let j = 0; j < 3; j++)
      b.put(
        "box",
        cyan,
        x,
        0.55 * s + j * 0.21,
        z,
        0.088,
        0.55,
        0.08,
        time,
        0,
        j % 2 ? 0.7 : -0.7,
        "lit",
      );
  if (e.scorch > 0) b.glow(x, 0.76 * s, z, colors.red, s * 1.65);
  if (e.stun > 0 && e.slow > 0)
    b.put("gem", colors.ice, x, 0.5 * s, z, 0.43 * s, 0.87 * s, 0.42 * s);
  if (e.state === "windup") b.glow(x, 0.94 * s, z, colors.red, 1.4 * s);
  if (e.cast < 0.6 && ["jammer", "healer", "summoner", "boss", "titan"].includes(k))
    b.put(
      "ring",
      k === "healer" ? colors.green : colors.violet,
      x,
      0.34,
      z,
      s,
      s,
      2,
      time,
      Math.PI / 2,
      0,
      "lit",
    );
  b.shadow(x, z, 2.1 * s, 0.29);
  if (e.hidden) {
    b.put("rock", 0x695541, x, 0.18, z, 0.43, 0.24, 0.38, time);
    return;
  }
  const a = Math.atan2(-x, -z),
    walk = e.state !== "march" ? 0 : Math.sin(time * 8 + e.id * 3);
  // Fliers ride their own wing beat: the body rises on the downstroke and the head and tail follow.
  const cycle = time * 1.45 + e.id * 0.37,
    bob = k === "wing" ? (e.stun > 0 ? 0.4 : 1) * Math.sin(tau * (cycle - 0.25)) : 0,
    nod = 0.05 * bob;
  const y = (k === "wing" ? 1.12 + 0.13 * bob : 0.085 + Math.abs(walk) * 0.065) * s;
  const hide =
    e.hit > 0
      ? 0xffddb8
      : e.stun > 0
        ? 0x6edbff
        : k === "healer"
          ? 0x408e74
          : k === "archer" || k === "summoner"
            ? 0x7834a0
            : 0x9b233e;
  const style = wingStyles[k];
  const armor = 0x342538,
    red = 0xea4832,
    bone = 0xffcd88;
  function part(
    shape: Shape,
    c: number,
    u: number,
    v: number,
    w: number,
    l: number,
    h: number,
    d: number,
    rx = 0,
    rz = 0,
    lit = false,
  ) {
    b.put(
      shape,
      c,
      x + (Math.cos(a) * u + Math.sin(a) * w) * s,
      y + v * s,
      z + (-Math.sin(a) * u + Math.cos(a) * w) * s,
      l * s,
      h * s,
      d * s,
      a,
      rx,
      rz,
      lit ? "lit" : "matte",
    );
  }
  part("stone", armor, 0, 0.43, -0.09, 0.39, 0.4, 0.53);
  part("rock", hide, 0, 0.68 + nod, 0.19, 0.39, 0.35, 0.38);
  part("rock", armor, 0, 0.56 + nod, 0.43, 0.31, 0.22, 0.22);
  part("gem", red, 0, 0.94 + nod, 0.16, 0.14, 0.22, 0.18);
  for (const side of [-1, 1]) {
    const q = walk * side;
    part("rock", hide, side * 0.38, 0.42, 0.11 + q * 0.13, 0.175, 0.32, 0.2, -q * 0.45);
    part("rock", armor, side * 0.38, 0.16, 0.22 + q * 0.14, 0.16, 0.16, 0.21);
    part("rock", hide, side * 0.24, 0.19, -0.31 - q * 0.13, 0.15, 0.21, 0.24, q * 0.5);
    part("cone", bone, side * 0.32, 0.93 + nod, 0.13, 0.115, 0.58, 0.13, -0.62, -side * 0.6);
    part(
      "gem",
      0xffdc3a,
      side * 0.145,
      0.74 + nod,
      0.505,
      0.108,
      0.069,
      0.078,
      0,
      side * 0.31,
      true,
    );
    part("cone", bone, side * 0.19, 0.49 + nod, 0.585, 0.046, 0.17, 0.052, Math.PI);
    if (s > 1.2 || k === "jammer") {
      part("rock", s > 1.5 ? gold : steel, side * 0.43, 0.71, -0.09, 0.26, 0.23, 0.32);
      part("cone", bone, side * 0.46, 0.95, -0.13, 0.1, 0.37, 0.1, -0.5, -side * 0.43);
    }
    if (style) part("stone", armor, side * 0.15, 0.7, -0.17, 0.17, 0.15, 0.21);
  }
  if (style) {
    const ca = Math.cos(a),
      sa = Math.sin(a);
    wings(
      b,
      e,
      style,
      time,
      cycle,
      s,
      e.hit > 0 || e.stun > 0 ? hide : (style.skin ?? hide),
      bone,
      (i, u, v, w) => {
        J[i * 3] = x + (ca * u + sa * w) * s;
        J[i * 3 + 1] = y + v * s;
        J[i * 3 + 2] = z + (-sa * u + ca * w) * s;
      },
    );
  }
  for (let j = 0; j < 3; j++)
    part(
      "cone",
      red,
      0,
      0.84 - j * 0.085 - nod * (j + 1) * 0.7,
      -0.12 - j * 0.2,
      0.115,
      0.37,
      0.12,
      -0.79,
    );
  if (["archer", "healer", "summoner", "jammer"].includes(k)) {
    part("pillar", brass, 0.52, 0.69, 0.29, 0.048, 1.34, 0.05);
    part(
      "gem",
      k === "healer" ? colors.green : colors.violet,
      0.52,
      1.37,
      0.29,
      0.15,
      0.24,
      0.15,
      0,
      0,
      true,
    );
  }
  b.glow(x + 0.41 * Math.sin(a) * s, y + 0.76 * s, z + 0.41 * Math.cos(a) * s, 0xff3810, 0.83 * s);
  if (e.hp < e.max || s >= 1.7) {
    const v = y + s * 1.42,
      l = 1.03 * s,
      r = e.hp / e.max;
    b.put("box", 0x261f2b, x, v, z, l + 0.055, 0.13, 0.045, 0, -0.88, 0, "lit");
    b.put(
      "box",
      0xfd6154,
      x - (l * (1 - r)) / 2,
      v + 0.023,
      z + 0.018,
      l * r,
      0.068,
      0.045,
      0,
      -0.88,
      0,
      "lit",
    );
  }
}
export function effects(
  b: Batch,
  g: Battle,
  detail: number,
  visible: (x: number, z: number) => boolean,
) {
  for (const s of g.shots.active) if (visible(s.x, s.z)) projectile(b, s, detail);
  let budget = [36, 68, 120, 200][detail]!;
  for (const f of g.effects.active) {
    if (!visible(f.x, f.z) || budget-- <= 0) continue;
    const r = f.radius,
      t = 1 - f.life / f.duration;
    if (f.type === "flame") {
      for (let j = 0; j < 4 + detail; j++) {
        const q = (t + j * 0.17) % 1,
          w = 0.11 + q * 0.19;
        b.put(
          "rock",
          j % 2 ? 0xff7122 : 0xffd454,
          f.x + (f.end.x - f.x) * q,
          1.45 - 0.6 * q + Math.sin(j + t * 5) * 0.1,
          f.z + (f.end.z - f.z) * q,
          w,
          w,
          w,
          j,
          t * 4,
          0,
          "lit",
        );
      }
    } else if (f.type === "blast" || f.type === "ash") {
      const dead = f.type === "ash";
      if (!dead) b.glow(f.x, 0.87, f.z, colors.amber, 3 * r * (1 - t) ** 3);
      for (let j = 0; j < 4 + detail * 2; j++) {
        const a = j * 2.4,
          q = polar(a, r * (dead ? 0.36 : 0.68) * t),
          w = (1 - t) * r * 0.145;
        b.put(
          "rock",
          dead ? 0x863043 : 0x645b55,
          f.x + q.x,
          0.16 + r * (dead ? 0.75 * (1 - t) : 0.85 * Math.sin(t * Math.PI)),
          f.z + q.z,
          w,
          w * 1.4,
          w,
          a,
          t * 5,
        );
        if (!dead)
          b.put("box", 0x291a19, f.x + q.x, 0.05, f.z + q.z, 0.046 * (1 - t), 0.03, r * 0.45, a);
      }
    } else if (f.type === "ring" || f.type === "well" || f.type === "burn") {
      if (f.type === "well") {
        for (let j = 0; j < 3; j++) {
          const angle = t * 7 + j * 2.09,
            q = polar(angle, 0.32);
          b.put(
            "ring",
            f.tint,
            f.x + q.x,
            0.64 + j * 0.08,
            f.z + q.z,
            r * (0.3 + j * 0.14),
            r * 0.33,
            1.6,
            angle,
            1.4,
            0,
            "lit",
          );
        }
        b.put("orb", 0x0c0428, f.x, 0.67, f.z, 0.46, 0.46, 0.46);
      }
      const d = f.type === "ring" ? t * r : r * (0.85 + Math.sin(18 * t) * 0.13);
      b.put("ring", f.tint, f.x, 0.5, f.z, d, d, 2 * (1 - t), 0, Math.PI / 2, 0, "lit");
      for (let j = 0; j < 6 + detail * 3; j++) {
        const p = polar((j * tau) / (6 + detail * 3) + t * 4, d);
        b.glow(f.x + p.x, 0.55, f.z + p.z, f.tint, 0.87 * (1 - t));
      }
    } else if (f.type === "burst") {
      for (let j = 0; j < 4 + detail * 2; j++) {
        const p = polar(j * 2.4, r * t * 0.87);
        b.put(
          "gem",
          f.tint,
          f.x + p.x,
          0.54 + Math.sin(t * 3) * r * (0.3 + (j % 3) * 0.3),
          f.z + p.z,
          0.064,
          0.16 * (1 - t),
          0.063,
          j,
          t * 5,
          0,
          "lit",
        );
      }
      b.glow(f.x, 0.83, f.z, f.tint, r * 2 * (1 - t));
    } else {
      const n = f.type === "arc" ? 6 : 1;
      let x = f.x,
        z = f.z;
      for (let j = 1; j <= n; j++) {
        const p = j / n,
          u = f.x + (f.end.x - f.x) * p + (j === n ? 0 : Math.sin(j * 7 + g.time * 42) * 0.23),
          v = f.z + (f.end.z - f.z) * p;
        const d = Math.hypot(x - u, z - v);
        b.put(
          "box",
          f.tint,
          (x + u) / 2,
          1.45 - 0.65 * (p - 0.5 / n),
          (z + v) / 2,
          0.059,
          0.059,
          Math.hypot(d, 0.65 / n),
          Math.atan2(u - x, v - z),
          Math.atan2(0.65 / n, d),
          0,
          "lit",
        );
        x = u;
        z = v;
      }
      b.glow(x, 0.85, z, f.tint, 1.25);
    }
  }
}
