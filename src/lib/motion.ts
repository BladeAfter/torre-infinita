import type { Point, Socket, Shot } from "./tower-game";
export function pivot(m: Socket) {
  return 1.42 + 0.055 * Math.min(5, m.level - 1);
}
export function length(m: Socket) {
  return (
    (m.kind === "shell" ? 1.28 : m.kind === "bolt" ? 0.81 : m.kind === "fire" ? 0.9 : 1.04) +
    0.045 * Math.min(5, m.level - 1)
  );
}
export function aimMount(m: Socket, p: Point, t: Point, step: number) {
  const desired = Math.atan2(t.x - p.x, t.z - p.z);
  const delta = Math.atan2(Math.sin(desired - m.angle), Math.cos(desired - m.angle));
  m.angle += Math.sign(delta) * Math.min(Math.abs(delta), step * 18);
  const pitch = m.kind === "shell" ? 0.77 : m.kind === "cannon" ? 0.22 : 0;
  m.pitch += Math.sign(pitch - m.pitch) * Math.min(Math.abs(pitch - m.pitch), step * 6);
  return Math.abs(delta) < 0.04 && Math.abs(m.pitch - pitch) < 0.01;
}
export function outlet(m: Socket, p: Point) {
  const r = length(m) * Math.cos(m.pitch);
  return {
    x: p.x + Math.sin(m.angle) * r,
    z: p.z + Math.cos(m.angle) * r,
    y: pivot(m) + length(m) * Math.sin(m.pitch),
  };
}
export function flight(s: Shot) {
  const t = s.age / (s.age + s.life || 1),
    arc = s.type === "shell" ? 3.9 : s.type === "cannon" ? 0.85 : 0;
  const y = s.startY + (0.76 - s.startY) * t + 4 * arc * t * (1 - t);
  const pitch = Math.atan2(
    0.76 - s.startY + 4 * arc * (1 - 2 * t),
    Math.max(0.1, Math.hypot(s.vx, s.vz) * (s.age + s.life)),
  );
  return { y, pitch };
}
