import type { Battle } from "../lib/tower-game";
const pitches = {
  core: 870,
  cannon: 129,
  bolt: 530,
  fire: 220,
  laser: 1200,
  shell: 81,
  tesla: 1530,
  gravity: 170,
  frost: 1780,
  drone: 740,
  enemy: 370,
  gate: 280,
  ward: 970,
  reactor: 620,
  repair: 1160,
};
export class CombatAudio {
  private voices = 0;
  play(b: Battle, context?: AudioContext) {
    if (context)
      for (const { kind, phase } of b.sounds) {
        if (this.voices >= 10) break;
        const heavy = kind === "shell" || kind === "cannon",
          impact = phase === "impact",
          wind = phase === "wind";
        const hz =
          (phase === "turn" ? 0.36 : phase === "travel" ? 1.47 : 1) *
          pitches[kind] *
          (0.95 + 0.1 * Math.random()) *
          (impact ? 0.49 : wind ? 0.64 : 1);
        const o = context.createOscillator(),
          gain = context.createGain(),
          now = context.currentTime;
        const duration = phase === "load" ? 0.056 : heavy && impact ? 0.39 : wind ? 0.11 : 0.155;
        o.type = heavy || kind === "fire" ? "sawtooth" : kind === "tesla" ? "square" : "triangle";
        o.frequency.setValueAtTime(hz, now);
        o.frequency.exponentialRampToValueAtTime(
          hz * (wind ? 1.8 : impact ? 0.23 : 0.5),
          now + duration,
        );
        gain.gain.setValueAtTime(
          phase === "travel" || phase === "turn" ? 0.01 : heavy && impact ? 0.069 : 0.023,
          now,
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        o.connect(gain);
        gain.connect(context.destination);
        this.voices++;
        o.onended = () => {
          this.voices--;
          o.disconnect();
          gain.disconnect();
        };
        o.start();
        o.stop(now + duration);
      }
    b.sounds.length = 0;
  }
}
