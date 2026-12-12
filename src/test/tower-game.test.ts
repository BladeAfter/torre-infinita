import { describe, expect, it } from "vitest";
import { buyUpgrade, newGame, pulse, tickGame } from "../lib/tower-game";
describe("infinite tower defense", () => {
  it("spawns an enemy that advances toward the tower", () => {
    const spawned = tickGame(newGame(), 0.05);
    expect(spawned.enemies).toHaveLength(1);
    expect(tickGame(spawned, 0.05).enemies[0]!.distance).toBeLessThan(220);
  });
  it("automatically shoots and rewards defeated enemies", () => {
    const game = { ...newGame(), remaining: 0, enemies: [{ id: 0, angle: 0, distance: 100, hp: 20, maxHp: 20 }] };
    const next = tickGame(game, 1);
    expect(next.kills).toBe(1); expect(next.coins).toBe(75);
  });
  it("charges for upgrades and refuses purchases without coins", () => {
    const next = buyUpgrade(newGame(), "damage");
    expect(next.damage).toBe(30); expect(next.coins).toBe(10);
    expect(buyUpgrade(next, "damage")).toBe(next);
  });
  it("repairs at most to full health", () => {
    expect(buyUpgrade({ ...newGame(), health: 90 }, "repair").health).toBe(100);
    expect(buyUpgrade(newGame(), "repair").coins).toBe(60);
  });
  it("damages the tower and ends the game at zero health", () => {
    const next = tickGame({ ...newGame(), health: 10, enemies: [{ id: 0, angle: 0, distance: 34, hp: 100, maxHp: 100 }] }, 0.05);
    expect(next.health).toBe(0); expect(next.over).toBe(true);
  });
  it("continues to another wave without a final level", () => {
    const next = tickGame({ ...newGame(), wave: 100, remaining: 0, breakClock: 2.99 }, 0.05);
    expect(next.wave).toBe(101); expect(next.remaining).toBe(207);
  });
  it("prevents using the pulse again before its cooldown", () => {
    const next = pulse(newGame());
    expect(next.pulseCooldown).toBe(8); expect(pulse(next)).toBe(next);
  });
});
