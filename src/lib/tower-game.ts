import { aimMount, outlet } from "./motion";
// Coordinates are in arena units. Only the fixed-step simulation writes combat state.
export const STEP = 1 / 60;
export const kinds = [
  "imp",
  "runner",
  "tank",
  "archer",
  "wing",
  "burrow",
  "healer",
  "summoner",
  "jammer",
  "giant",
  "elite",
  "boss",
  "titan",
] as const;
type Kind = (typeof kinds)[number];
export const modules = {
  cannon: ["Canhão", 12, "Explode em área ao acertar.", 1.45, 9, 10],
  frost: ["Criocristal", 14, "Congela grupos próximos.", 1.9, 7, 10],
  tesla: ["Tesla", 18, "Salta entre até 4 alvos.", 1.25, 7, 12],
  bolt: ["Balista", 14, "Atravessa uma fila de inimigos.", 1.1, 11, 7],
  fire: ["Incinerador", 16, "Queima um leque à frente.", 0.17, 5, 2],
  gravity: ["Gravidade", 19, "Forma um poço de atração.", 4, 8, 16],
  laser: ["Laser", 20, "Fixa um feixe no mesmo alvo.", 0.1, 9, 1.5],
  drone: ["Drones", 22, "Patrulha e dispara em órbita.", 0.67, 7, 6],
  shell: ["Artilharia", 24, "Bombardeia o alvo mais distante.", 2.8, 16, 17],
  gate: ["Portal", 25, "Invoca um guardião por 6 s.", 9, 11, 28],
  reactor: ["Reator", 12, "Gera 14 de energia por segundo.", 0, 0, 0],
  ward: ["Escudo", 15, "Absorve até 35 pontos de dano.", 0, 0, 0],
  repair: ["Restaurador", 16, "Cura 3 de vida a cada 2 s.", 2, 0, 7],
} as const;
export type Mod = keyof typeof modules;
export const perks = {
  volley: ["Disparo duplo", "O núcleo mira um inimigo adicional.", 3],
  shock: ["Reação em cadeia", "Cada abate explode nos arredores.", 3],
  orbit: ["Anel orbital", "Uma lâmina em órbita atinge inimigos.", 2],
  pierce: ["Perfuração", "As adagas atravessam o primeiro alvo e atingem mais um.", 2],
  ricochet: ["Ricochete", "Cada tiro do núcleo salta para outro alvo.", 2],
  ice: ["Geada", "Os tiros do núcleo retardam o alvo.", 1],
  mend: ["Autorreparo", "Recupera 1 de vida por segundo.", 1],
  efficiency: ["Circuito frio", "Dissipa 45% mais calor.", 1],
  power: ["Sobrecarga", "Aumenta o dano de todas as armas em 25%.", 1],
  reserve: ["Reserva", "Receba 16 unidades de liga arcana.", 1],
} as const;
export type Perk = keyof typeof perks;
export const stages = [
  "Torre de Vigília",
  "Torre Fortificada",
  "Bastião de Guerra",
  "Fortaleza Arcana",
  "Cidadela Imperial",
  "Fortaleza Celestial",
  "Núcleo Dimensional",
  "Cidadela Cósmica",
];
export type Upgrade = "damage" | "rate" | "repair";
export type Mode = "Ataque" | "Defesa" | "Regeneração";
export type Priority = "Próximo" | "Forte" | "Distante";
export type Point = { x: number; z: number };
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const center = { x: 0, z: 0 };
export const polar = (a: number, r: number) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r });
export const positions = Array.from({ length: 4 }, (_, i) =>
  polar(Math.PI / 4 + (i * Math.PI) / 2, 2.48),
);
export const colors = {
  cyan: 0x47faff,
  amber: 0xffad36,
  red: 0xff4527,
  ice: 0x8ddaff,
  violet: 0xbb69ff,
  green: 0x48ffac,
};
export const special = (wave: number): Kind | null =>
  wave % 100 === 0 ? "titan" : wave % 25 === 0 ? "boss" : wave % 10 === 0 ? "elite" : null;
export const waveSize = (wave: number) => 10 + Math.floor(wave * 1.65);
export const levelCost = (level: number) => 7 + level * 3;

class Pool<T> {
  active: T[] = [];
  private free: T[] = [];
  add(data: T) {
    const obj = this.free.pop();
    if (obj) Object.assign(obj, data);
    const value = obj ?? data;
    this.active.push(value);
    return value;
  }
  sweep(keep: (item: T) => boolean) {
    let i = 0;
    for (const item of this.active)
      if (keep(item)) this.active[i++] = item;
      else this.free.push(item);
    this.active.length = i;
  }
}
export type Enemy = Point & {
  id: number;
  kind: Kind;
  hp: number;
  max: number;
  size: number;
  speed: number;
  hit: number;
  attack: number;
  slow: number;
  stun: number;
  phase: number;
  cast: number;
  age: number;
  hidden: boolean;
  kick: number;
  scorch: number;
  shock: number;
  state: "march" | "windup" | "attack" | "stun" | "hit";
};
export type Shot = Point & {
  startY: number;
  bounced: boolean;
  vx: number;
  vz: number;
  age: number;
  life: number;
  power: number;
  type: Mod | "core" | "enemy";

  target: number;
  pierced: Set<number> | null;
  tint: number;
};
type Effect = Point & {
  end: Point;
  life: number;
  duration: number;
  radius: number;
  tint: number;
  type: "ash" | "blast" | "flame" | "beam" | "ring" | "burst" | "well" | "burn" | "arc";
};
export type Socket = {
  kind: Mod;
  level: number;
  heat: number;
  wait: number;
  lock: number;
  angle: number;
  pitch: number;
  charge: number;
  fired: number;
  mounted: number;
  target: number;
  guardian: number;
  unit: Point;
};
const socket = (kind: Mod): Socket => ({
  kind,
  level: 1,
  heat: 0,
  wait: 0,
  lock: 0,
  angle: 0,
  pitch: 0,
  charge: 0,
  fired: 99,
  mounted: 0,
  target: -1,
  guardian: 0,
  unit: { ...center },
});

class Grid {
  cells = new Map<number, Enemy[]>();
  rebuild(enemies: Enemy[]) {
    for (const cell of this.cells.values()) cell.length = 0;
    for (const e of enemies) {
      const key = Math.floor(e.x / 2) * 128 + Math.floor(e.z / 2);
      let cell = this.cells.get(key);
      if (!cell) {
        cell = [];
        this.cells.set(key, cell);
      }
      cell.push(e);
    }
  }
  near(p: Point, r: number, fn: (e: Enemy, d: number) => void) {
    for (let i = Math.floor((p.x - r) / 2); i <= Math.floor((p.x + r) / 2); i++)
      for (let j = Math.floor((p.z - r) / 2); j <= Math.floor((p.z + r) / 2); j++) {
        const cell = this.cells.get(i * 128 + j);
        if (cell)
          for (const e of cell)
            if (e.hp > 0 && !e.hidden) {
              const d = dist(e, p);
              if (d <= r) fn(e, d);
            }
      }
  }
}
export class Battle {
  wave = 1;
  health = 100;
  energy = 100;
  shield = 0;
  coins = 60;
  alloy = 12;
  kills = 0;
  level = 1;
  xp = 0;
  damage = 20;
  rate = 1.45;
  time = 0;
  remaining = waveSize(1);
  spawnClock = 0;
  breakClock = 0;
  cooldown = 0;
  mode: Mode = "Ataque";
  priority: Priority = "Próximo";
  sockets: (Socket | null)[] = [null, null, null, null];
  core = socket("laser");
  enemies = new Pool<Enemy>();
  shots = new Pool<Shot>();
  effects = new Pool<Effect>();
  grid = new Grid();
  choices: Perk[] = [];
  buffs: Partial<Record<Perk, number>> = {};
  serial = 0;
  sounds: { kind: Shot["type"]; phase: "wind" | "fire" | "impact" | "load" | "turn" | "travel" }[] =
    [];
  private sound(
    kind: Shot["type"],
    phase: "wind" | "fire" | "impact" | "load" | "turn" | "travel",
  ) {
    if (this.sounds.length < 24) this.sounds.push({ kind, phase });
  }
  hurt = 0;
  orbitWait = 0;
  constructor(private seed = 42) {
    for (let i = 0; i < 9; i++)
      this.spawn(
        i === 3 || i === 7 ? "tank" : "imp",
        polar((i * 2 * Math.PI) / 9 + 0.34, [6.7, 7.2, 7, 8.7, 7.6, 9, 7.1, 7.2, 6.8][i]!),
      );
    this.remaining -= 9;
    this.grid.rebuild(this.enemies.active);
  }
  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  get over() {
    return this.health <= 0;
  }
  get stage() {
    return Math.min(7, Math.floor((this.level - 1) / 2) + this.sockets.filter(Boolean).length);
  }
  get damageScale() {
    return (1 + (this.buffs.power ?? 0) * 0.25) * (this.mode === "Ataque" ? 1.15 : 1);
  }
  get maxShield() {
    return this.sockets.reduce((v, m) => v + (m?.kind === "ward" ? 35 * m.level : 0), 0);
  }
  get synergies() {
    const list = [];
    if (this.has("frost") && this.has("tesla")) list.push("Tempestade criogênica");
    if (this.has("fire") && this.has("gravity")) list.push("Núcleo de plasma");
    if (this.has("laser") && this.has("frost")) list.push("Feixe prismático");
    if (this.has("drone") && this.has("tesla")) list.push("Enxame elétrico");
    if (this.has("shell") && this.has("fire")) list.push("Bombardeio infernal");
    return list;
  }
  has(kind: Mod) {
    return this.sockets.some((m) => m?.kind === kind && m.lock <= 0);
  }
  cost(k: Upgrade) {
    return k === "repair"
      ? 40
      : k === "damage"
        ? 50 + (this.damage - 20) * 3
        : 50 + Math.round((this.rate - 1.45) * 100);
  }
  buy(k: Upgrade) {
    if (this.over || this.coins < this.cost(k) || (k === "repair" && this.health >= 100))
      return false;
    this.coins -= this.cost(k);
    if (k === "damage") this.damage += 10;
    if (k === "rate") this.rate += 0.3;
    if (k === "repair") this.health = Math.min(100, this.health + 30);
    return true;
  }
  build(i: number, k: Mod | null) {
    if (this.over || !Number.isInteger(i) || i < 0 || i >= 4) return false;
    const old = this.sockets[i];
    if (k === null && old) {
      this.alloy += Math.floor((modules[old.kind][1] * old.level) / 2);
      this.sockets[i] = null;
      this.shield = Math.min(this.shield, this.maxShield);
    } else if (k && this.alloy >= modules[k][1] && (!old || old.kind === k)) {
      this.alloy -= modules[k][1];
      if (old) old.level++;
      else this.sockets[i] = socket(k);
    } else return false;
    return true;
  }
  private draft() {
    if (this.xp < levelCost(this.level) || this.choices.length || this.over) return;
    this.xp -= levelCost(this.level);
    this.level++;
    const bag = (Object.keys(perks) as Perk[]).filter(
      (k) => !this.buffs[k] || ["reserve", "power", "mend", "efficiency"].includes(k),
    );
    while (this.choices.length < 3) {
      const weights = bag.map((k) => [0, 8, 4, 2][perks[k][2]]!);
      let n = this.random() * weights.reduce((a, b) => a + b, 0);
      const i = weights.findIndex((w) => (n -= w) < 0);
      this.choices.push(bag.splice(i, 1)[0]!);
    }
  }
  select(k: Perk) {
    if (!this.choices.includes(k)) return;
    this.buffs[k] = (this.buffs[k] ?? 0) + 1;
    if (k === "reserve") this.alloy += 16;
    this.choices = [];
    this.draft();
  }
  spawn(kind: Kind, p: Point) {
    const size =
      kind === "titan"
        ? 2.8
        : kind === "boss"
          ? 2.3
          : kind === "elite" || kind === "giant"
            ? 1.7
            : kind === "tank"
              ? 1.35
              : kind === "runner"
                ? 0.8
                : 1;
    const hp = Math.round(
      (20 + this.wave * 2.3 + 0.085 * this.wave ** 2) *
        size ** 2 *
        (kind === "titan" ? 6 : kind === "boss" ? 4 : kind === "elite" ? 2 : 1),
    );
    return this.enemies.add({
      ...p,
      id: ++this.serial,
      kind,
      size,
      hp,
      max: hp,
      speed:
        ((0.92 + Math.min(1.9, this.wave * 0.028)) *
          (kind === "runner" ? 1.8 : kind === "wing" ? 1.45 : 1)) /
        Math.sqrt(size),
      hit: 0,
      attack: 0.4,
      slow: 0,
      stun: 0,
      phase: 1,
      cast: 3,
      age: 0,
      hidden: kind === "burrow",
      state: "march",
      kick: 0,
      scorch: 0,
      shock: 0,
    });
  }
  private director() {
    if (!this.remaining) {
      if (!this.enemies.active.length && !this.shots.active.some((s) => s.type === "enemy")) {
        this.breakClock += STEP;
        if (this.breakClock >= 2.5) {
          this.wave++;
          this.remaining = waveSize(this.wave);
          this.breakClock = 0;
          this.coins += 25;
          this.alloy += 5;
          this.spawnClock = 0;
        }
      }
      return;
    }
    if ((this.spawnClock -= STEP) > 0 || this.enemies.active.length >= 300) return;
    const index = waveSize(this.wave) - this.remaining;
    const boss =
      index === 0 ? special(this.wave) : index === 1 && this.wave % 50 === 0 ? "elite" : null;
    const formation = this.wave % 3;
    const angle =
      formation === 0
        ? Math.floor(index / 5) * 2.4 + (index % 5) * 0.15
        : formation === 2
          ? index * Math.PI + index * 0.32
          : this.random() * Math.PI * 2;
    const kind =
      boss ?? kinds[Math.floor(this.random() * Math.min(10, 1 + Math.floor(this.wave * 0.75)))]!;
    // Ground formations enter through one of eight gaps in the perimeter.
    const lane = (Math.round(angle / (Math.PI / 4)) * Math.PI) / 4;
    const entry = kind === "wing" || kind === "burrow" ? angle : lane + Math.sin(angle * 4) * 0.079;
    this.spawn(kind, polar(entry, 12.4));
    this.remaining--;
    this.spawnClock = Math.max(0.07, 0.55 / (1 + this.wave * 0.075));
  }
  private fx(
    type: Effect["type"],
    p: Point,
    tint: number,
    radius = 1,
    duration = 0.3,
    end: Point = p,
  ) {
    if (this.effects.active.length < 400)
      this.effects.add({
        type,
        x: p.x,
        z: p.z,
        tint,
        radius,
        duration,
        life: duration,
        end: { x: end.x, z: end.z },
      });
  }
  private hit(e: Enemy, power: number) {
    if (e.hp <= 0) return;
    e.hp -= power * (e.kind === "tank" ? 0.85 : 1);
    e.hit = 0.14;
    e.kick = Math.min(0.22, (power / e.max) * 0.36) / e.size;
    e.state = "hit";
    if (e.hp > 0) return;
    this.kills++;
    this.xp += e.size > 1.5 ? 5 : 1;
    this.coins += 15;
    this.alloy += e.size > 1.5 ? 6 : this.kills % 3 === 0 ? 1 : 0;
    this.fx("ash", e, colors.amber, e.size, 0.48);
    if (this.buffs.shock) this.grid.near(e, 1.65, (t) => this.hit(t, this.damage * 0.36));
  }
  private harm(amount: number) {
    const loss = amount * (this.mode === "Defesa" ? 0.55 : 1);
    this.health = Math.max(0, this.health - Math.max(0, loss - this.shield));
    this.shield = Math.max(0, this.shield - loss);
    this.hurt = 0.28;
  }
  pulse() {
    if (this.over || this.cooldown > 0 || this.choices.length) return false;
    this.cooldown = 8;
    for (const e of this.enemies.active) {
      this.hit(e, this.damageScale * this.damage * 2);
      e.stun = 0.75;
    }
    this.fx("ring", center, colors.cyan, 13, 0.65);
    this.enemies.sweep((e) => e.hp > 0);
    this.draft();
    return true;
  }
  private aim(p: Point, r: number, priority: Priority = this.priority, skip = -1, focus = -1) {
    let best = -Infinity,
      chosen: Enemy | undefined;
    this.grid.near(p, r, (e, d) => {
      const score =
        e.id === focus ? Infinity : priority === "Forte" ? e.hp : priority === "Distante" ? d : -d;
      if (e.id !== skip && score > best) {
        best = score;
        chosen = e;
      }
    });
    return chosen as Enemy | undefined;
  }
  private shoot(
    p: Point,
    e: Point,
    type: Shot["type"],
    power: number,
    target = -1,
    startY = type === "core" ? 4.46 + this.stage * 0.135 : 1.42,
    bounced = false,
  ) {
    const d = Math.max(0.01, dist(p, e)),
      speed = type === "enemy" ? 6 : type === "shell" ? 7 : 18;
    this.shots.add({
      x: p.x,
      z: p.z,
      startY,
      bounced,
      vx: ((e.x - p.x) * speed) / d,
      vz: ((e.z - p.z) * speed) / d,
      life: type === "bolt" ? 1 : d / speed,
      age: 0,
      power,
      type,

      target,
      pierced:
        type === "bolt" || (type === "core" && this.buffs.pierce && !bounced)
          ? new Set<number>()
          : null,
      tint:
        type === "enemy"
          ? colors.red
          : type === "cannon" || type === "shell"
            ? colors.amber
            : colors.cyan,
    });
    this.sound(type, "fire");
  }
  private projectiles() {
    const shots = this.shots.active;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]!;
      if ((s.type === "core" && !s.pierced?.size) || s.type === "drone") {
        const e = this.enemies.active.find((e) => e.id === s.target && e.hp > 0);
        if (e) {
          const d = dist(s, e) || 0.001;
          s.vx = ((e.x - s.x) * 18) / d;
          s.vz = ((e.z - s.z) * 18) / d;
          s.life = d / 18;
        }
      }
      if (s.age < 0.06 && s.age + STEP >= 0.06 && s.life > 0.1) this.sound(s.type, "travel");
      const dt = Math.min(STEP, s.life);
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.age += dt;
      s.life -= dt;
      if (s.type === "enemy") {
        if (s.life <= 0) this.harm(s.power);
        continue;
      }
      if (s.type === "frost") {
        if (s.life <= 0) {
          this.sound("frost", "impact");
          this.grid.near(s, 2, (e) => {
            e.slow = 3;
            e.stun = 0.75;
            this.hit(e, s.power);
          });
          this.fx("ring", s, colors.ice, 2);
          this.fx("burst", s, colors.ice, 1.35);
        }
        continue;
      }
      if (s.type === "shell" || s.type === "cannon") {
        if (s.life <= 0) {
          const r = s.type === "shell" ? 2.9 : 1.85;
          this.sound(s.type, "impact");
          this.grid.near(s, r, (e, d) => {
            this.hit(e, s.power);
            const shift = (0.38 * (1 - d / r)) / (Math.max(d, 0.1) * e.size);
            e.x += (e.x - s.x) * shift;
            e.z += (e.z - s.z) * shift;
          });
          this.fx("blast", s, colors.amber, r, 0.7);
          this.fx("burst", s, colors.amber, r);
          this.fx("ring", s, colors.amber, r);
          if (s.type === "shell" && this.has("fire")) this.fx("burn", s, colors.red, r, 2.5);
        }
        continue;
      }
      this.grid.near(s, 1.4, (e, d) => {
        if (s.pierced?.has(e.id) || d > 0.42 * e.size || s.age < 0) return;
        if (s.type !== "bolt" && !s.pierced?.size && e.id !== s.target) return;
        this.sound(s.type, "impact");
        this.hit(e, s.power);
        this.fx("burst", e, s.tint, 0.52, 0.19);
        s.pierced?.add(e.id);
        if (s.type === "core" && s.pierced?.size === 1) {
          s.age = 0;
          s.life = 0.26;
          s.startY = 0.76;
        } else if (s.type !== "bolt") {
          s.life = 0;
          s.age = -1;
        }
        if (s.type === "core" && this.buffs.ice) e.slow = 2;
        if (
          (s.type === "core" && this.buffs.ricochet && (!s.pierced || s.pierced.size === 2)) ||
          (s.type === "drone" && this.has("tesla"))
        ) {
          const t = this.aim(e, 3.5, "Próximo", e.id);
          if (t && s.type === "core" && !s.pierced?.has(t.id)) {
            if (!s.bounced) this.shoot(e, t, "core", s.power * 0.7, t.id, 0.76, true);
          } else if (t && s.type === "drone") {
            this.hit(t, s.power * 0.7);
            this.fx("arc", e, colors.cyan, 1, 0.18, t);
          }
        }
      });
    }
    this.shots.sweep((s) => s.life > 0);
  }
  private operate(m: Socket, p: Point, i: number) {
    const core = i === -1,
      k = m.kind;
    const [, , , delay, range, energy] = modules[k];
    m.mounted += STEP;
    m.fired += STEP;
    if (m.wait > STEP && m.wait <= STEP * 2 && delay > 0.6) this.sound(core ? "core" : k, "load");
    m.wait -= STEP;
    m.lock -= STEP;
    m.heat = Math.max(0, m.heat - STEP * 12 * (1 + 0.45 * (this.buffs.efficiency ?? 0)));
    if (m.lock > 0 || (!core && k === "reactor")) return;
    if (k === "ward" && !core) {
      if (this.shield < this.maxShield && this.energy > 5) {
        this.shield = Math.min(this.maxShield, this.shield + STEP * 6 * m.level);
        this.energy -= STEP * 4;
      }
      return;
    }
    if (!core && k === "drone") {
      m.unit = polar(this.time * 1.15 + i, 4.2);
      p = m.unit;
    }
    if (!core && k === "gate") {
      if (m.guardian <= 0 && m.wait <= 0 && this.energy >= energy && this.enemies.active.length) {
        this.energy -= energy;
        m.guardian = 6;
        m.wait = delay;
        this.fx("ring", p, colors.violet, 2);
      }
      if (m.guardian <= 0) return;
      m.guardian -= STEP;
      m.unit = polar(-this.time * 0.7 + i, 3.4);
      if (Math.floor(m.guardian * 2) === Math.floor((m.guardian + STEP) * 2)) return;
      const t = this.aim(m.unit, range);
      if (t) {
        this.hit(t, 30 * this.damageScale * m.level);
        this.fx("arc", m.unit, colors.violet, 1, 0.22, t);
      }
      return;
    }
    const fee = core ? 3 : energy;
    const physical = !core && ["cannon", "shell", "bolt", "frost"].includes(k);
    if ((!physical && m.wait > 0) || this.energy < fee) return;
    if (k === "repair" && !core) {
      if (this.health < 100) {
        this.health = Math.min(100, this.health + 3 * m.level);
        this.energy -= fee;
        m.wait = delay;
        this.fx("ring", center, colors.green, 2);
      }
      return;
    }
    const t = this.aim(
      p,
      core ? 10.8 : range,
      k === "shell" ? "Distante" : this.priority,
      -1,
      !core && k === "laser" ? m.target : -1,
    );
    if (!t) {
      m.charge = 0;
      return;
    }
    if (physical && m.target !== t.id) this.sound(k, "turn");
    m.target = t.id;
    if (physical) {
      const ready = aimMount(m, p, t, STEP);
      if (m.wait > 0.13) return;
      if (!m.charge) this.sound(k, "wind");
      m.charge += STEP;
      if (!ready || m.charge < 0.1 || m.wait > 0 || m.mounted < 0.1) return;
    } else m.angle = Math.atan2(t.x - p.x, t.z - p.z);
    m.fired = 0;
    m.charge = 0;
    if (!core && !physical && k !== "drone") this.sound(k, "fire");
    m.wait = core ? 1 / this.rate : delay;
    this.energy -= fee;
    m.heat += core ? 5 : fee * 1.55;
    if (m.heat >= 100) {
      m.lock = 3;
      m.heat = 90;
    }
    const dmg = this.damageScale * this.damage * m.level;
    if (core) {
      this.shoot(p, t, "core", dmg, t.id);
      const extra = this.buffs.volley && this.aim(p, 10.8, this.priority, t.id);
      if (extra) this.shoot(p, extra, "core", dmg, extra.id);
      return;
    }
    switch (k) {
      case "frost": {
        const tip = outlet(m, p);
        this.shoot(tip, t, k, dmg * 0.65, t.id, tip.y);
        break;
      }
      case "tesla": {
        const chain = [t];
        let from = p;
        for (let j = 0; j < 4; j++) {
          const enemy = chain[j];
          if (!enemy) break;
          this.fx("arc", from, colors.cyan, 1, 0.23, enemy);
          enemy.shock = 0.28;
          this.hit(enemy, dmg);
          if (this.has("frost"))
            this.grid.near(enemy, 1.6, (e) => {
              e.stun = 0.6;
              e.slow = 2;
            });
          this.grid.near(enemy, 3, (e) => {
            if (!chain.includes(e)) chain.push(e);
          });
          from = enemy;
        }
        break;
      }
      case "fire":
        this.grid.near(p, range, (e, d) => {
          if ((e.x - p.x) * Math.sin(m.angle) + (e.z - p.z) * Math.cos(m.angle) > d * 0.84) {
            e.scorch = 0.55;
            this.hit(e, dmg * 0.27);
            this.fx("flame", outlet(m, p), colors.amber, 1, 0.19, e);
            this.fx("burst", e, colors.red, 0.45, 0.17);
          }
        });
        break;
      case "gravity":
        this.fx("well", t, colors.violet, 2.8, 2.8);
        this.hit(t, dmg);
        break;
      case "laser": {
        this.fx("beam", outlet(m, p), colors.red, 1, 0.12, t);
        this.hit(t, dmg * 0.24);
        const other = this.has("frost") && this.aim(t, 3, "Próximo", t.id);
        if (other) {
          this.fx("beam", t, colors.ice, 1, 0.12, other);
          this.hit(other, dmg * 0.15);
        }
        break;
      }
      default: {
        const tip = physical ? outlet(m, p) : { ...p, y: 1.42 };
        this.shoot(tip, t, k, dmg * (k === "shell" ? 3 : k === "cannon" ? 1.6 : 1), t.id, tip.y);
      }
    }
  }
  private advance(e: Enemy) {
    if (e.hp <= 0) return;
    e.age += STEP;
    e.scorch -= STEP;
    e.shock -= STEP;
    e.hit -= STEP;
    e.slow -= STEP;
    e.stun -= STEP;
    e.cast -= STEP;
    const d = dist(e, center) || 0.01;
    if (e.stun > 0) {
      e.state = "stun";
      return;
    }
    e.state = e.hit > 0 ? "hit" : "march";
    if (e.hidden && d < 4) e.hidden = false;
    if (e.kind === "titan" || e.kind === "boss") {
      if (e.hp < e.max * (1 - e.phase * 0.32) && e.phase < 3) {
        e.phase++;
        e.speed *= 1.25;
        e.stun = 0.65;
        e.state = "stun";
        this.fx("ring", e, colors.red, 4);
        for (const m of this.sockets) if (m && this.random() < 0.5) m.lock = 3;
        return;
      }
    }
    if (e.cast <= 0) {
      e.cast = 4;
      if (e.kind === "healer")
        this.grid.near(e, 3, (t) => {
          t.hp = Math.min(t.max, t.hp + t.max * 0.16);
          this.fx("beam", e, colors.green, 1, 0.3, t);
        });
      if (e.kind === "jammer") {
        const slots = this.sockets.filter((m) => !!m),
          m = slots[Math.floor(this.random() * slots.length)];
        if (m) {
          m.lock = 2.5;
          this.fx("arc", e, colors.red, 1, 0.4, positions[this.sockets.indexOf(m)]!);
        }
      }
      if (e.kind === "summoner" || e.kind === "boss" || e.kind === "titan") {
        for (let j = 0; j < e.phase + 1 && this.enemies.active.length < 300; j++)
          this.spawn("runner", { x: e.x + this.random() - 0.5, z: e.z + this.random() - 0.5 });
      }
    }
    const ranged = e.kind === "archer" || e.kind === "summoner";
    if (d > (ranged ? 6 : 1.25 + e.size * 0.36)) {
      const pace = (STEP * e.speed * (e.slow > 0 ? 0.42 : 1)) / d;
      e.x -= e.x * pace;
      e.z -= e.z * pace;
      if (!e.hidden && e.kind !== "wing")
        this.grid.near(e, 1.9, (n, r) => {
          if (n === e || !r) return;
          const push = (Math.max(0, 0.33 * (e.size + n.size) - r) * 0.13) / r;
          e.x += (e.x - n.x) * push;
          e.z += (e.z - n.z) * push;
        });
    } else {
      e.attack -= STEP;
      e.state = e.attack < 0.35 ? "windup" : "attack";
      if (e.attack > 0) return;
      e.state = "attack";
      e.attack = ranged ? 2 : 1.4;
      const amount = (5 + this.wave * 0.65) * e.size * e.phase;
      if (ranged) this.shoot(e, center, "enemy", amount);
      else {
        this.harm(amount);
        this.fx("burst", e, colors.red, 0.7);
      }
    }
  }
  step() {
    if (this.over || this.choices.length) return;
    this.time += STEP;
    this.hurt -= STEP;
    this.cooldown = Math.max(0, this.cooldown - STEP);
    this.director();
    this.grid.rebuild(this.enemies.active);
    const supply = this.sockets.reduce(
      (v, m) => v + (m?.kind === "reactor" && m.lock <= 0 ? 14 * m.level : 0),
      18,
    );
    this.energy = Math.min(100, this.energy + supply * STEP);
    const regen = this.mode === "Regeneração" && this.energy > 5 ? 4 : 0;
    this.energy -= regen * STEP;
    this.health = Math.min(100, this.health + (regen + (this.buffs.mend ?? 0)) * STEP);
    for (const e of this.enemies.active) {
      this.advance(e);
      if (this.over) return;
    }
    for (const f of this.effects.active) {
      f.life -= STEP;
      if (f.type === "burn" || f.type === "well")
        this.grid.near(f, f.radius, (e) => {
          if (f.type === "well") {
            e.x += (f.x - e.x) * STEP * 1.7;
            e.z += (f.z - e.z) * STEP * 1.7;
          }
          if (f.type === "burn" || this.has("fire"))
            this.hit(e, STEP * this.damage * this.damageScale);
        });
    }
    this.effects.sweep((f) => f.life > 0);
    if (this.buffs.orbit && (this.orbitWait -= STEP) <= 0) {
      this.orbitWait = 0.12;
      this.grid.near(polar(this.time * 2, 3.2), 1, (e) =>
        this.hit(e, this.damage * this.damageScale * 0.8),
      );
    }
    this.projectiles();
    if (this.over) return;
    this.operate(this.core, center, -1);
    this.sockets.forEach((m, i) => {
      if (m) this.operate(m, positions[i]!, i);
    });
    this.enemies.sweep((e) => e.hp > 0);
    this.draft();
  }
}
