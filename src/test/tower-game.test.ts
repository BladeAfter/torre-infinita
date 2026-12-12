import { outlet, flight } from "../lib/motion";
import { positions } from "../lib/tower-game";
import { expect, describe, it } from "vitest";
import { Battle, STEP, special, waveSize, modules, type Mod } from "../lib/tower-game";
const advance = (b: Battle, s: number) => {
  for (let i = 0; i < Math.round(s / STEP); i++) b.step();
};
function empty() {
  const b = new Battle();
  b.enemies.active.length = 0;
  b.remaining = 0;
  return b;
}
describe("Cerco infinito", () => {
  it("inicia cercado, aproxima e só causa dano após a trajetória", () => {
    const b = new Battle(),
      e = b.enemies.active[0]!,
      d = Math.hypot(e.x, e.z);
    b.step();
    expect(Math.hypot(e.x, e.z)).toBeLessThan(d);
    expect(b.shots.active.length).toBe(1);
    expect(b.kills).toBe(0);
    advance(b, 0.5);
    expect(b.kills).toBe(1);
    expect(b.coins).toBe(75);
  });
  it("respeita custos, limite de reparo e reinício", () => {
    const b = new Battle();
    expect(b.buy("repair")).toBe(false);
    expect(b.buy("damage")).toBe(true);
    expect(b.coins).toBe(10);
    expect(b.buy("damage")).toBe(false);
    expect(b.damage).toBe(30);
    b.health = 89;
    b.coins = 40;
    b.buy("repair");
    expect(b.health).toBe(100);
    expect(new Battle().damage).toBe(20);
  });
  it("não duplica abates e bloqueia pulso por 8 s", () => {
    const b = new Battle();
    expect(b.pulse()).toBe(true);
    expect(b.kills).toBe(7);
    expect(b.pulse()).toBe(false);
    expect(b.cooldown).toBe(8);
    advance(b, 0.3);
    expect(b.kills).toBe(7);
  });
  it("interrompe simulação ao perder", () => {
    const b = empty();
    b.health = 1;
    b.spawn("giant", { x: 1, z: 0 });
    b.core.lock = 10;
    advance(b, 1);
    expect(b.over).toBe(true);
    const t = b.time;
    advance(b, 1);
    expect(b.time).toBe(t);
  });
  it("troca de horda e continua após o colosso", () => {
    for (const w of [10, 25, 100, 101, 500]) {
      const b = empty();
      b.wave = w - 1;
      advance(b, 2.6);
      expect(b.wave).toBe(w);
      expect(b.remaining).toBeLessThan(waveSize(w));
      if (special(w)) expect(b.enemies.active[0]?.kind).toBe(special(w));
    }
  });
  it("oferece três melhorias distintas e pausa até uma escolha válida", () => {
    const b = new Battle();
    advance(b, 12);
    expect(new Set(b.choices).size).toBe(3);
    const t = b.time;
    advance(b, 1);
    expect(b.time).toBe(t);
    const k = b.choices[0]!;
    b.select(k);
    b.select(k);
    expect(b.buffs[k]).toBe(1);
    b.step();
    expect(b.time).toBeGreaterThan(t);
  });
  it("cobra liga por posição e reembolsa apenas uma vez", () => {
    const b = new Battle();
    expect(b.build(0, "frost")).toBe(false);
    expect(b.build(1, "cannon")).toBe(true);
    expect(b.stage).toBe(1);
    expect(b.build(1, null)).toBe(true);
    expect(b.build(1, null)).toBe(false);
    expect(b.alloy).toBe(6);
  });
  it.each(Object.keys(modules) as Mod[])("integra %s ao combate", (k) => {
    const b = empty();
    b.alloy = 100;
    b.energy = 40;
    b.health = 50;
    b.core.lock = 100;
    b.build(0, k);
    const e = b.spawn("tank", { x: 4, z: 4 });
    advance(b, 1.2);
    if (k === "repair") expect(b.health).toBeGreaterThan(50);
    else if (k === "ward") expect(b.shield).toBeGreaterThan(0);
    else if (k === "reactor") expect(b.energy).toBeGreaterThan(70);
    else expect(e.hp).toBeLessThan(e.max);
  });
  it("ativa fusão e respeita bloqueio térmico", () => {
    const b = empty();
    b.alloy = 100;
    b.build(0, "tesla");
    b.build(1, "frost");
    b.sockets[1]!.wait = 3;
    const e = b.spawn("giant", { x: 4, z: 4 });
    b.sockets[0]!.heat = 99;
    b.step();
    expect(e.stun).toBeGreaterThan(0);
    expect(b.sockets[0]!.lock).toBeGreaterThan(0);
  });
  it("repete resultados para uma mesma semente", () => {
    const play = () => {
      const b = new Battle(17);
      for (let i = 0; i < 6000; i++) {
        if (b.choices[0]) b.select(b.choices[0]);
        b.step();
      }
      return [b.time, b.health, b.kills, b.wave, b.over];
    };
    expect(play()).toEqual(play());
  });
});

describe("Comportamentos especiais", () => {
  it("faz o colosso mudar de fase duas vezes", () => {
    const b = empty();
    b.core.lock = 100;
    const e = b.spawn("titan", { x: 8, z: 0 });
    e.hp = e.max * 0.6;
    b.step();
    expect(e.phase).toBe(2);
    e.hp = e.max * 0.25;
    advance(b, 1);
    expect(e.phase).toBe(3);
    advance(b, 2.2);
    expect(b.enemies.active.some((e) => e.kind === "runner")).toBe(true);
  });
  it("bloqueia um módulo e depois o libera", () => {
    const b = empty();
    b.build(2, "reactor");
    b.core.lock = 100;
    const e = b.spawn("jammer", { x: 9, z: 0 });
    e.cast = 0;
    b.step();
    expect(b.has("reactor")).toBe(false);
    advance(b, 2.6);
    expect(b.has("reactor")).toBe(true);
  });
  it("mantém o escavador protegido até emergir", () => {
    const b = empty();
    const e = b.spawn("burrow", { x: 4.5, z: 0 });
    advance(b, 0.3);
    expect(b.shots.active).toHaveLength(0);
    expect(e.hidden).toBe(true);
    advance(b, 0.4);
    expect(e.hidden).toBe(false);
    expect(b.shots.active.length).toBe(1);
  });
  it("cobra energia e mantém a torre sob controle do jogador", () => {
    const b = empty();
    b.health = 50;
    b.energy = 0;
    b.mode = "Regeneração";
    advance(b, 1);
    expect(b.health).toBeGreaterThan(50);
    expect(b.energy).toBeLessThan(18);
    b.build(1, "cannon");
    b.energy = 0;
    b.core.lock = 10;
    b.spawn("giant", { x: 5, z: 0 });
    b.step();
    expect(b.shots.active).toHaveLength(0);
  });
  it("faz cada disparo de balista atingir cada alvo apenas uma vez", () => {
    const b = empty();
    b.core.lock = 50;
    b.alloy = 100;
    b.build(0, "bolt");
    const a = b.spawn("giant", { x: 4, z: 4 }),
      c = b.spawn("giant", { x: 4.35, z: 4.35 });
    a.stun = c.stun = 1;
    advance(b, 0.45);
    expect(a.max - a.hp).toBeCloseTo(23);
    expect(c.max - c.hp).toBeCloseTo(23);
  });
  it("arcos de cura alcançam somente aliados próximos", () => {
    const b = empty();
    b.core.lock = 20;
    const h = b.spawn("healer", { x: 4, z: 4 });
    h.cast = 0;
    const near = b.spawn("tank", { x: 3, z: 3 }),
      far = b.spawn("tank", { x: -3, z: 3 });
    near.hp = far.hp = 10;
    b.step();
    expect(near.hp).toBeGreaterThan(10);
    expect(far.hp).toBe(10);
  });
});

describe("Arsenal", () => {
  it("sincroniza quatro plataformas, bocas e colisões", () => {
    const b = empty();
    b.alloy = 200;
    b.core.lock = 99;
    const kinds = ["cannon", "shell", "bolt", "frost"] as const;
    kinds.forEach((k, i) => {
      b.build(i, k);
      const p = positions[i]!;
      b.spawn("giant", { x: p.x * 3, z: p.z * 3 }).stun = 2;
    });
    const seen = new Set<string>();
    const damage = new Map<number, number>();
    for (let step = 0; step < 22; step++) {
      b.step();
      for (const s of b.shots.active)
        if (!s.age) {
          const i = kinds.findIndex((k) => k === s.type);
          const m = b.sockets[i]!;
          const tip = outlet(m, positions[i]!);
          expect(s.x).toBeCloseTo(tip.x);
          expect(s.z).toBeCloseTo(tip.z);
          expect(flight(s).y).toBeCloseTo(tip.y);
          expect(Math.sin(m.angle) * s.vz - Math.cos(m.angle) * s.vx).toBeCloseTo(0);
          seen.add(s.type);
          damage.set(s.target, (damage.get(s.target) ?? 0) + s.power);
        }
    }
    expect(seen.size).toBe(4);
    for (const m of b.sockets) if (m) m.lock = 10;
    advance(b, 1.5);
    for (const e of b.enemies.active) expect(e.max - e.hp).toBeCloseTo(damage.get(e.id) ?? 0);
  });
  it("aplica ricochete uma vez só, após o segundo percurso", () => {
    const b = empty();
    b.buffs.ricochet = 1;
    const a = b.spawn("giant", { x: 4, z: 0 }),
      c = b.spawn("giant", { x: 6, z: 0 });
    a.stun = c.stun = 2;
    advance(b, 0.24);
    expect(a.hp).toBeLessThan(a.max);
    expect(c.hp).toBe(c.max);
    advance(b, 0.3);
    expect(c.max - c.hp).toBeCloseTo(16.1);
    expect(a.max - a.hp).toBeCloseTo(23);
  });
});

it("perfura dois alvos, uma vez cada", () => {
  const b = empty();
  b.buffs.pierce = 1;
  const group = [3, 5, 7].map((x) => b.spawn("giant", { x, z: 0 }));
  group.forEach((e) => (e.stun = 1));
  advance(b, 0.6);
  expect(group.map((e) => Math.round(e.max - e.hp))).toEqual([23, 23, 0]);
});
