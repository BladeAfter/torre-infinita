export type Enemy = { id: number; angle: number; distance: number; hp: number; maxHp: number };
export type Game = { wave: number; health: number; coins: number; kills: number; damage: number; rate: number; enemies: Enemy[]; remaining: number; spawnClock: number; shotClock: number; breakClock: number; pulseCooldown: number; shots: number; target: number | null; nextId: number; over: boolean };
export type Upgrade = "damage" | "rate" | "repair";
export function newGame(): Game {
  return { wave: 1, health: 100, coins: 60, kills: 0, damage: 20, rate: 1, enemies: [], remaining: 7, spawnClock: 0.8, shotClock: 0, breakClock: 0, pulseCooldown: 0, shots: 0, target: null, nextId: 0, over: false };
}
export function upgradeCost(game: Game, kind: Upgrade): number {
  return kind === "repair" ? 40 : kind === "damage" ? 50 + (game.damage - 20) * 3 : 50 + Math.round((game.rate - 1) * 100);
}
export function buyUpgrade(game: Game, kind: Upgrade): Game {
  const cost = upgradeCost(game, kind);
  if (game.over || game.coins < cost || (kind === "repair" && game.health === 100)) return game;
  return { ...game, coins: game.coins - cost, damage: game.damage + (kind === "damage" ? 10 : 0), rate: game.rate + (kind === "rate" ? 0.3 : 0), health: kind === "repair" ? Math.min(100, game.health + 30) : game.health };
}
function reward(game: Game): Game {
  const killed = game.enemies.filter(e => e.hp <= 0).length;
  return { ...game, coins: game.coins + killed * 15, kills: game.kills + killed, enemies: game.enemies.filter(e => e.hp > 0) };
}
export function pulse(game: Game): Game {
  if (game.over || game.pulseCooldown > 0) return game;
  return reward({ ...game, pulseCooldown: 8, enemies: game.enemies.map(e => ({ ...e, hp: e.hp - 40 })) });
}
export function tickGame(game: Game, dt: number): Game {
  if (game.over) return game;
  let next = { ...game, enemies: game.enemies.map(e => ({ ...e, distance: e.distance - dt * (12 + game.wave * 1.7) })), spawnClock: game.spawnClock + dt, shotClock: game.shotClock + dt, pulseCooldown: Math.max(0, game.pulseCooldown - dt) };
  if (next.remaining > 0 && next.spawnClock >= 0.8) {
    const hp = 30 + next.wave * 10;
    next.enemies.push({ id: next.nextId, angle: (next.nextId * 2.399) % (Math.PI * 2), distance: 220, hp, maxHp: hp });
    next.nextId++; next.remaining--; next.spawnClock = 0;
  }
  const closest = [...next.enemies].sort((a, b) => a.distance - b.distance)[0];
  if (closest && next.shotClock >= 1 / next.rate) {
    next.enemies = next.enemies.map(e => e.id === closest.id ? { ...e, hp: e.hp - next.damage } : e);
    next.shotClock = 0; next.shots++; next.target = closest.angle;
    next = reward(next);
  }
  const hits = next.enemies.filter(e => e.distance <= 34).length;
  next.health = Math.max(0, next.health - hits * 10);
  next.enemies = next.enemies.filter(e => e.distance > 34);
  next.over = next.health === 0;
  if (!next.over && next.remaining === 0 && next.enemies.length === 0) {
    next.breakClock += dt;
    if (next.breakClock >= 3) { next.wave++; next.remaining = 5 + next.wave * 2; next.breakClock = 0; next.spawnClock = 0; next.coins += 25; }
  }
  return next;
}
