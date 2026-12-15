import type { Battle, Enemy } from "../lib/tower-game";
import { positions } from "../lib/tower-game";
import type { View } from "./arena";
const wingReach: Partial<Record<Enemy["kind"], number>> = {
  wing: 1.2,
  elite: 1.25,
  boss: 1.3,
  titan: 1.35,
};
export function fallback(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  function render(b: Battle, t: number, v: View) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    c.fillStyle = "#142b36";
    c.fillRect(0, 0, w, h);
    c.save();
    const scale = (h / Math.max(20.8, Math.min(32, (22 * h) / w))) * v.zoom;
    c.translate(w / 2, h / 2);
    c.scale(scale, scale * 0.77);
    c.translate(-v.x, 1.1 - v.z);
    function path(d: string, color: string) {
      c.fillStyle = color;
      c.fill(new Path2D(d));
    }
    function disc(x: number, z: number, r: number, col: string) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, z, r, 0, Math.PI * 2);
      c.fill();
    }
    disc(0, 0, 13, "#305355");
    for (let j = 0; j < 8; j++) {
      c.rotate(Math.PI / 4);
      for (let i = 0; i < 17; i++) {
        c.fillStyle = i % 2 ? "#586263" : "#526367";
        c.fillRect(-0.87, i * 0.76, 1.74, 0.71);
      }
    }
    for (let i = 0; i < 360; i++) {
      const x = 21 * Math.sin(i * 71),
        z = 19 * Math.cos(i * 3);
      if (Math.hypot(x, z) < 12) continue;
      c.save();
      c.translate(x, z);
      disc(0, 0, 1, "#142134");
      path(
        "M-1 0 L-.55 -.9 L-.8 -.9 L0 -3.5 L.8 -.9 L.55 -.9 L1 0Z",
        i % 2 ? "#276051" : "#1c4853",
      );
      c.restore();
    }
    disc(0, 0, 3.14, "#b99864");
    disc(0, 0, 3, "#303950");
    disc(0, 0, 2, "#526780");
    positions.forEach(({ x, z }, i) => {
      disc(x, z, 0.5, "#c9a066");
      disc(x, z, 0.41, "#24354a");
      disc(x, z, 0.22, "#53edff");
      if (b.sockets[i]) {
        const m = b.sockets[i]!;
        c.save();
        c.translate(x, z);
        c.rotate(-m.angle);
        path("M-.4 -.45L.4 -.45L.35 .45L-.35 .45Z", "#876338");
        if (["cannon", "shell", "laser", "fire", "frost"].includes(m.kind)) {
          path("M-.29 -.4L.29 -.4L.18 .72L.25 .92L-.25 .92L-.18 .72Z", "#253c59");
          c.fillStyle = "#ecbb67";
          for (const y of [0, 0.61, 0.81]) c.fillRect(-0.24, y, 0.48, 0.08);
        } else path("M0 -.75L.4 0L0 .75L-.4 0Z", "#6cefff");
        c.restore();
      }
    });
    path("M-1.5 .5 L-1 -3 L1 -3 L1.5 .5 L0 1Z", "#93abb9");
    path("M0 1V-3H1L1.5 .5Z", "#556788");
    c.fillStyle = "#b68959";
    c.fillRect(-1.5, -3.1, 3, 0.46);
    for (let i = -1; i <= 1; i++) c.fillRect(i - 0.28, -3.6, 0.56, 0.6);
    c.shadowBlur = 22;
    c.shadowColor = "#12ffff";
    path("M0 -5.6L.61 -4.4L0 -3.3L-.61 -4.4Z", "#55faff");
    c.shadowBlur = 0;
    for (const e of b.enemies.active) {
      c.save();
      c.translate(e.x, e.z);
      c.scale(e.size, e.size);
      disc(0, 0, 0.5, "#192030");
      c.translate(0, Math.sin(t * 8 + e.id) * 0.06);
      const reach = wingReach[e.kind];
      if (reach)
        for (const j of [-1, 1]) {
          const open =
            e.kind === "wing"
              ? 0.72 + 0.28 * Math.sin(t * 9 + e.id)
              : e.state === "windup" || e.cast < 0.6
                ? 1
                : e.state === "march" || e.state === "hit"
                  ? 0.5 + 0.06 * Math.sin(t * 8 + e.id)
                  : 0.42 + 0.03 * Math.sin(t * 1.7 + e.id);
          c.save();
          c.translate(j * 0.3, -0.72);
          c.scale(j * reach * open * (e.hit > 0 ? 0.85 : 1), reach);
          path(
            "M0 0L.55 -.5L1.25 -.62L1.5 -.1L1.2 -.22L1.1 .28L.82 .08L.62 .5L.42 .18L.1 .3Z",
            e.hit > 0 ? "#ffb9a0" : e.kind === "boss" ? "#4b2f9a" : "#74203a",
          );
          c.strokeStyle = "#e8b77a";
          c.lineWidth = 0.05;
          c.lineJoin = "round";
          c.stroke(
            new Path2D("M0 0L.55 -.5L1.25 -.62M.55 -.5L1.5 -.1M.55 -.5L1.1 .28M.55 -.5L.62 .5"),
          );
          c.restore();
        }
      path(
        "M-.46 0L-.63 -.75L-.28 -.6L-.55 -1.37L-.1 -.97H.1L.55 -1.37L.28 -.6L.63 -.75L.46 0L0 -.18Z",
        e.hit > 0 ? "#ffa888" : "#c34145",
      );
      for (const j of [-1, 1]) disc(j * 0.21, -0.6, 0.088, "#ffdc7a");
      c.restore();
    }
    for (const f of b.effects.active) {
      c.strokeStyle = "#" + f.tint.toString(16).padStart(6, "0");
      c.lineWidth = 0.093;
      c.beginPath();
      if (f.type === "arc" || f.type === "beam") {
        c.moveTo(f.x, f.z);
        c.lineTo(f.end.x, f.end.z);
      } else c.arc(f.x, f.z, f.radius * (1 - f.life / f.duration), 0, Math.PI * 2);
      c.stroke();
    }
    for (const s of b.shots.active) {
      c.save();
      c.translate(s.x, s.z);
      c.rotate(-Math.atan2(s.vx, s.vz));
      if (s.type === "core" || s.type === "bolt") {
        path("M0 .85L-.15 -.1L0 -.25L.15 -.1Z", "#f4fbff");
        c.fillStyle = "#ffbb47";
        c.fillRect(-0.26, -0.27, 0.52, 0.08);
        c.fillRect(-0.04, -0.6, 0.08, 0.36);
      } else disc(0, 0, 0.174, s.type === "enemy" ? "#ff5148" : "#6effff");
      c.restore();
    }
    c.restore();
  }
  return { render, dispose() {} };
}
