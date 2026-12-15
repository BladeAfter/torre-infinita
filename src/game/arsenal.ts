import * as T from "three";
import type { Batch } from "./art";
import { positions, polar, colors, type Battle, type Shot } from "../lib/tower-game";
import { pivot, length, outlet, flight } from "../lib/motion";
const gold = 0xfdb955,
  steel = 0x546886,
  dark = 0x172339,
  silver = 0xe0edff,
  cyan = colors.cyan,
  pi = Math.PI;
export function barrel() {
  const profile = [
    [0, -0.42],
    [0.23, -0.4],
    [0.31, -0.28],
    [0.31, 0.06],
    [0.24, 0.19],
    [0.193, 0.79],
    [0.25, 0.84],
    [0.25, 0.98],
    [0.21, 1],
    [0.147, 1],
    [0.14, 0.68],
    [0, 0.68],
  ];
  return new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x!, y!)),
    20,
  );
}
export function blade() {
  const v: number[] = [];
  for (const side of [-1, 1])
    for (const face of [-1, 1]) {
      const a = [0, 0, -0.24],
        b = [side * 0.155, 0, -0.08],
        c = [0, 0.065 * face, -0.025],
        d = [0, 0, 0.82],
        e = [side * 0.083, 0, 0.38];
      v.push(...a, ...b, ...c, ...b, ...e, ...c, ...e, ...d, ...c);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
function dagger(b: Batch, x: number, y: number, z: number, a: number, p: number, scale = 1) {
  const at = (l: number) =>
    [
      x + Math.sin(a) * l * scale * Math.cos(p),
      y + Math.sin(p) * l * scale,
      z + Math.cos(a) * l * scale * Math.cos(p),
    ] as const;
  b.put("blade", silver, x, y, z, scale, scale, scale, a, -p, 0, "metal");
  b.put("box", gold, ...at(-0.23), 0.57 * scale, 0.108 * scale, 0.1 * scale, a, -p, 0, "metal");
  b.put("pillar", dark, ...at(-0.42), 0.065 * scale, 0.34 * scale, 0.065 * scale, a, pi / 2 - p);
  b.put("gem", gold, ...at(-0.62), 0.097 * scale, 0.1 * scale, 0.13 * scale, a, -p);
  for (const l of [-0.22, 0.03, 0.19])
    b.put("gem", cyan, ...at(l), 0.052 * scale, 0.08 * scale, 0.064 * scale, a, -p, 0, "lit");
}
export function arsenal(b: Batch, g: Battle, t: number, detail: number) {
  if (g.buffs.orbit) {
    const a = g.time * 2,
      p = polar(a, 3.2);
    dagger(b, p.x, 1, p.z, a + pi / 2, 0, 1.35);
    b.glow(p.x, 0.99, p.z, cyan, 0.74);
  }
  const crown = 4.46 + g.stage * 0.135;
  for (let j = 0; j < 3; j++) {
    const a = g.core.angle + t * 0.84 + (j * 2 * pi) / 3,
      p = polar(a, 0.81);
    dagger(b, p.x, crown - 0.28, p.z, a, 0.96, 0.45);
  }
  for (let i = 0; i < 4; i++) {
    const p = positions[i]!,
      m = g.sockets[i],
      { x, z } = p;
    const axis = pi / 4 + (i * pi) / 2;
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4,
        q = polar(a, 0.57);
      b.put("box", j % 2 ? gold : steel, x + q.x, 0.4, z + q.z, 0.21, 0.18, 0.16, a, 0, 0, "metal");
    }
    for (const side of [-1, 1])
      b.put(
        "box",
        cyan,
        x * 0.79 + side * 0.12,
        0.36,
        z * 0.79,
        0.035,
        0.04,
        1.03,
        axis,
        0,
        0,
        "lit",
      );
    if (!m) continue;
    const k = m.kind,
      n = Math.min(m.level, 6),
      a = m.angle,
      h = pivot(m),
      L = length(m),
      pitch = m.pitch;
    const lift = Math.min(1, m.mounted * 10),
      recoil = 0.23 * Math.sin(Math.min(1, m.fired / 0.31) ** 0.5 * pi);
    const c =
      m.lock > 0
        ? 0x824137
        : k === "fire" || k === "shell"
          ? colors.amber
          : k === "gravity" || k === "gate"
            ? colors.violet
            : k === "laser"
              ? colors.red
              : k === "repair"
                ? colors.green
                : cyan;
    const local = (u: number, v: number, d: number) =>
      [
        x + u * Math.cos(a) + Math.sin(a) * d,
        v - (1 - lift) * 0.58,
        z - u * Math.sin(a) + Math.cos(a) * d,
      ] as const;
    const along = (d: number, u = 0) =>
      local(u, h + Math.sin(pitch) * (d - recoil), Math.cos(pitch) * (d - recoil));
    b.put("taper", steel, x, 0.72, z, 0.57, 0.6, 0.57, a, 0, 0, "metal");
    for (const v of [0.56, 0.94, 1.07])
      b.put("pillar", v === 0.94 ? dark : gold, x, v, z, 0.55, 0.085, 0.55, a, 0, 0, "metal");
    if (detail > 0)
      for (let j = 0; j < 14; j++) {
        const angle = a + (j * pi) / 7,
          q = polar(angle, 0.51);
        b.put("box", steel, x + q.x, 1, z + q.z, 0.115, 0.18, 0.14, angle, 0, 0, "metal");
        b.put("pillar", gold, x + q.x, 1.11, z + q.z, 0.045, 0.045, 0.045);
      }
    for (const sign of [-1, 1]) {
      b.put("box", steel, ...local(sign * 0.34, 1.22, 0), 0.16, 0.46, 0.56, a, 0, 0, "metal");
      b.put(
        "pillar",
        gold,
        ...local(sign * 0.44, 1.35, 0),
        0.17,
        0.13,
        0.17,
        a,
        0,
        pi / 2,
        "metal",
      );
      if (n >= 2)
        b.put(
          "box",
          gold,
          ...local(sign * 0.5, 1.34, -0.14),
          0.085,
          0.57,
          0.71,
          a,
          0.16,
          sign * 0.2,
          "metal",
        );
      if (n >= 2 && detail) {
        b.put(
          "box",
          steel,
          ...local(sign * 0.55, 1.34, -0.14),
          0.04,
          0.41,
          0.55,
          a,
          0.16,
          sign * 0.2,
          "metal",
        );
        for (const d of [-0.32, 0.04])
          b.put(
            "pillar",
            silver,
            ...local(sign * 0.59, 1.4, d),
            0.045,
            0.08,
            0.045,
            a,
            0,
            pi / 2,
            "metal",
          );
      }
      if (n >= 3)
        b.put("gem", c, ...local(sign * 0.49, 1.72, -0.32), 0.12, 0.38, 0.13, a, -0.48, 0, "lit");
      if (n >= 4)
        b.put(
          "taper",
          silver,
          ...local(sign * 0.58, 1.37, 0.24),
          0.145,
          0.74,
          0.15,
          a,
          1.45,
          0,
          "metal",
        );
      if (n >= 5) {
        const q = polar(t + (sign * pi) / 2, 0.8);
        b.put("gem", gold, x + q.x, 2 + 0.14 * Math.sin(t * 3), z + q.z, 0.17, 0.39, 0.16, t);
      }
    }
    if (n >= 6) {
      b.put("ring", colors.violet, x, 2, z, 0.92, 0.92, 3, t, 0.88, 0, "lit");
      b.put("stone", dark, x, 2.4, z, 0.23);
    }
    if (["cannon", "shell", "fire", "frost", "laser"].includes(k)) {
      const w = k === "shell" ? 1.16 : k === "cannon" ? 1 : 0.76;
      b.put("barrel", steel, ...along(0), w, L, w, a, pi / 2 - pitch, 0, "metal");
      for (const d of [-0.23, 0.02, 0.26, 0.76, 0.89]) {
        const r = (d < 0.12 ? 0.326 : d < 0.3 ? 0.253 : d > 0.8 ? 0.263 : 0.214) * w;
        b.put("ring", gold, ...along(d * L), r, r, 1.72, a, -pitch, 0, "metal");
      }
      b.put("pillar", dark, ...along(0.79 * L), 0.144 * w, 0.02, 0.144 * w, a, pi / 2 - pitch);
      b.put("gem", c, ...along(-0.42), 0.17, 0.17, 0.21, a, -pitch, 0, "lit");
      for (const side of [-1, 1]) {
        b.put(
          "pillar",
          gold,
          ...along(0.34, side * 0.267),
          0.054,
          0.53,
          0.054,
          a,
          pi / 2 - pitch,
          0,
          "metal",
        );
        b.put(
          "pillar",
          silver,
          ...local(side * 0.267, h, 0.55),
          0.032,
          0.36,
          0.032,
          a,
          pi / 2 - pitch,
          0,
          "metal",
        );
        if (k === "fire" || k === "frost")
          b.put(
            k === "fire" ? "taper" : "gem",
            k === "fire" ? 0x9d382a : 0x71e4ff,
            ...local(side * 0.37, h + 0.15, -0.34),
            0.16,
            0.55,
            0.16,
            a,
            -0.45,
          );
        if (k === "laser")
          b.put("gem", c, ...along(0.78, side * 0.21), 0.073, 0.08, 0.46, a, -pitch, 0, "lit");
      }
    } else if (k === "bolt") {
      b.put("box", 0x99542a, ...local(0, h, 0), 0.25, 0.23, 1.54, a);
      const draw = 0.72 * Math.min(1, m.fired / 0.7);
      for (const side of [-1, 1]) {
        b.put(
          "box",
          gold,
          ...local(side * 0.43, h, 0.24),
          0.96,
          0.14,
          0.14,
          a,
          0,
          side * 0.16,
          "metal",
        );
        b.put(
          "box",
          silver,
          ...local(side * 0.45, h, 0.24 - draw / 2),
          0.026,
          0.033,
          Math.hypot(0.9, draw),
          a + Math.atan2(side * 0.9, draw),
        );
      }
      if (m.fired > 0.32)
        b.put("pillar", steel, ...local(0, h + 0.14, 0.12), 0.05, 1.4, 0.05, a, pi / 2);
    } else if (k === "tesla") {
      b.put("pillar", steel, x, 1.64, z, 0.16, 1.19, 0.16);
      for (let j = 0; j < 6; j++)
        b.put(
          "ring",
          j % 2 ? gold : cyan,
          x,
          1.32 + j * 0.14,
          z,
          0.36 - j * 0.021,
          0.36 - j * 0.021,
          3,
          t,
          pi / 2,
          0,
          j % 2 ? "metal" : "lit",
        );
      b.put("stone", cyan, x, 2.24, z, 0.23, 0.23, 0.23, t, 0, 0, "lit");
    } else if (["gravity", "ward", "gate"].includes(k)) {
      for (let j = 0; j < 3; j++)
        b.put(
          "ring",
          j === 1 ? c : gold,
          x,
          1.75,
          z,
          0.55,
          0.55,
          3,
          t + j,
          k === "gate" ? 0.12 : t + j,
          0,
          j === 1 ? "lit" : "metal",
        );
      b.put("stone", k === "gravity" ? dark : c, x, 1.75, z, 0.29, 0.29, 0.29, t);
    } else {
      b.put("gem", c, x, 1.62, z, 0.35, 0.62, 0.35, t, 0, 0, "lit");
      for (let j = 0; j < 4; j++) {
        const q = polar(t + (j * pi) / 2, 0.42);
        b.put("taper", gold, x + q.x, 1.5, z + q.z, 0.092, 0.8, 0.092, t);
      }
    }
    if (k === "drone" || m.guardian > 0) {
      const u = m.unit;
      b.put("rock", steel, u.x, 1.42, u.z, 0.4, 0.32, 0.45);
      b.put("blade", gold, u.x, 1.58, u.z, 0.85, 0.85, 1, t * 6, 0, 0, "metal");
      b.glow(u.x, 1.42, u.z, c, 1.3);
    }
    const tip = outlet(m, p);
    if (m.fired < 0.14 && detail > 0 && (k === "cannon" || k === "shell")) {
      for (let j = 0; j < 6; j++) {
        const q = polar(j * 2.4, m.fired * 3);
        b.put(
          "gem",
          colors.amber,
          tip.x + q.x,
          tip.y + m.fired * (j + 1),
          tip.z + q.z,
          0.025,
          0.1,
          0.025,
          j,
          j,
          0,
          "lit",
        );
      }
    }
    if (m.charge > 0) b.glow(tip.x, tip.y, tip.z, c, 0.55);
    if (m.fired < 0.24 && ["shell", "cannon", "fire", "frost"].includes(k)) {
      b.glow(tip.x, tip.y, tip.z, k === "frost" ? cyan : colors.amber, 1.8 * (1 - m.fired / 0.24));
      if (detail) b.put("stone", 0x887e77, tip.x, tip.y + m.fired * 2, tip.z, 0.12, 0.13, 0.12, t);
    }
  }
}
export function projectile(b: Batch, s: Shot, detail: number) {
  const { x, z } = s,
    a = Math.atan2(s.vx, s.vz),
    { y, pitch } = flight(s);
  if (s.type === "core") dagger(b, x, y, z, a, pitch);
  else if (s.type === "bolt") {
    b.put("pillar", 0xc48c51, x, y, z, 0.055, 1.24, 0.055, a, pi / 2);
    b.put(
      "cone",
      silver,
      x + 0.65 * Math.sin(a),
      y,
      z + 0.65 * Math.cos(a),
      0.156,
      0.44,
      0.156,
      a,
      pi / 2,
      0,
      "metal",
    );
  } else if (s.type === "shell" || s.type === "cannon") {
    b.put("orb", dark, x, y, z, 0.23, 0.23, 0.23, a, 0, 0, "metal");
    for (const angle of [0, pi / 2])
      b.put("ring", colors.amber, x, y, z, 0.234, 0.234, 2, a + s.age * 6, angle, 0, "lit");
  } else b.put("gem", s.tint, x, y, z, 0.15, 0.15, 0.46, a, -pitch, 0, "lit");
  for (let j = 1; j < detail + 3; j++)
    b.glow(
      x - s.vx * 0.014 * j,
      y - 0.24 * j * Math.sin(pitch),
      z - s.vz * 0.014 * j,
      s.tint,
      0.46 - j * 0.054,
    );
}
