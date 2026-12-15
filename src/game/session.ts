import { CombatAudio } from "./audio";
import { Battle, STEP, positions } from "../lib/tower-game";
import type { Quality, View } from "./arena";
import { fallback } from "./fallback";
export type Panel = "Forja" | "Módulos" | "Energia" | "Mira" | "Opções" | "Pausa" | "Guia" | null;
export class Session {
  game = new Battle((Math.random() * 4294967296) >>> 0);
  started = false;
  panel: Panel = null;
  speed = 1;
  best = 0;
  sound = true;
  slot = 0;
  quality: Quality = "Automática";
  auto = 2;
  fps = 0;
  view: View = { x: 0, z: 0, zoom: 1 };
  ready = false;
  flat = false;
  audio?: AudioContext;
  update = () => {};
  get playing() {
    return (
      this.ready && this.started && !this.panel && !this.game.choices.length && !this.game.over
    );
  }
  zoom(factor: number) {
    this.view.zoom = Math.max(0.76, Math.min(2.12, this.view.zoom * factor));
  }
  tone(pitch: number, end: number, volume = 0.05, duration = 0.16) {
    if (!this.sound || !window.AudioContext) return;
    const a = (this.audio ??= new AudioContext());
    if (a.state === "suspended") void a.resume();
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = "triangle";
    o.frequency.value = pitch;
    o.frequency.exponentialRampToValueAtTime(end, a.currentTime + duration);
    o.connect(g);
    g.connect(a.destination);
    g.gain.value = volume;
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + duration);
    o.start();
    o.stop(a.currentTime + duration);
  }
  action() {
    if (!this.ready || this.panel || this.game.choices.length) return;
    if (!this.started || this.game.over) {
      if (this.game.over) this.game = new Battle((Math.random() * 4294967296) >>> 0);
      this.started = true;
      this.best = Math.max(this.best, 1);
      this.tone(160, 620, 0.18, 0.52);
    } else if (this.game.pulse()) this.tone(610, 45, 0.25, 0.64);
    this.update();
  }
  open(panel: Panel) {
    if (this.game.choices.length || this.game.over) return;
    this.panel = panel;
    this.tone(430, 310, 0.037, 0.09);
    this.update();
  }
  pause() {
    this.open(this.panel ? null : this.started ? "Pausa" : "Guia");
  }
}
export function attach(s: Session, canvas: HTMLCanvasElement, update: () => void) {
  s.update = update;
  let last = 0,
    acc = 0,
    hud = 0,
    fpsAt = 0,
    count = 0,
    visualTime = 0,
    raf = 0,
    disposed = false;
  const combatAudio = new CombatAudio();
  const pointers = new Map<number, { x: number; y: number }>();
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    s.zoom(Math.exp(-e.deltaY * 0.0014));
  };
  let tap: { x: number; y: number } | null = null;
  function down(e: PointerEvent) {
    tap = pointers.size ? null : { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function move(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 7) tap = null;
    const other = [...pointers.values()].find((q) => q !== p);
    if (other) {
      const before = Math.hypot(other.x - p.x, other.y - p.y);
      if (before > 0) s.zoom(Math.hypot(other.x - e.clientX, other.y - e.clientY) / before);
    } else {
      const scale =
        Math.max(20.8, Math.min(32, (22 * canvas.clientHeight) / canvas.clientWidth)) /
        canvas.clientHeight /
        s.view.zoom;
      s.view.x = Math.min(6, Math.max(-6, s.view.x - (e.clientX - p.x) * scale));
      s.view.z = Math.min(5, Math.max(-5, s.view.z - ((e.clientY - p.y) * scale) / 0.77));
    }
    p.x = e.clientX;
    p.y = e.clientY;
  }
  function up(e: PointerEvent) {
    pointers.delete(e.pointerId);
    if (!tap || e.type !== "pointerup" || !s.ready) return;
    tap = null;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const px = (h * s.view.zoom) / Math.max(20.8, Math.min(32, (22 * h) / w));
    const index = positions.findIndex(({ x, z }) => {
      const cx = w / 2 + (x - s.view.x) * px;
      const cy = h / 2 + ((z - s.view.z) * 0.773 + (s.flat ? 0.85 : 0.46)) * px;
      return Math.hypot(e.offsetX - cx, e.offsetY - cy) < Math.max(18, px * 0.68);
    });
    if (index >= 0) {
      s.slot = index;
      s.open("Módulos");
    }
  }
  function key(e: KeyboardEvent) {
    if (e.repeat) return;
    if (e.code === "Escape" || e.code === "KeyP") {
      s.pause();
      e.preventDefault();
    }
    if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
      s.action();
      e.preventDefault();
    }
  }
  function hide() {
    if (document.hidden && s.playing) s.open("Pausa");
    last = 0;
    acc = 0;
  }
  function lost(e: Event) {
    e.preventDefault();
    if (s.playing) s.open("Pausa");
    s.ready = false;
    update();
  }
  function restored() {
    s.ready = true;
    update();
  }
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("keydown", key);
  let arena: ReturnType<typeof import("./arena").createArena>;
  async function mount() {
    const module = await import("./arena").catch(() => null);
    if (disposed) return;
    const gl = module && canvas.getContext("webgl2", { antialias: true, alpha: false });
    s.flat = !gl;
    if (canvas.clientWidth < 700) s.auto = 1;
    arena = gl && module ? module.createArena(canvas, gl) : fallback(canvas);
    s.ready = true;
    let frozen = "",
      warmup = 12,
      fastSamples = 0;
    function frame(now: number) {
      const dt = last ? Math.min(0.2, (now - last) / 1000) : 0;
      last = now;
      if (!document.hidden && s.ready) {
        const b = s.game;
        if (s.playing) {
          acc += dt * s.speed;
          while (acc >= STEP && s.playing) {
            b.step();
            acc -= STEP;
          }
          if (!s.playing) {
            acc = 0;
            s.tone(b.over ? 180 : 540, b.over ? 40 : 1050, 0.16, 0.6);
            update();
          }
          s.best = Math.max(s.best, b.wave);
          combatAudio.play(b, s.sound ? s.audio : undefined);
          visualTime += dt * s.speed;
        } else if (!s.started && !s.panel) visualTime += dt;
        const freeze = s.panel || b.over || b.choices.length;
        const id = freeze
          ? [
              canvas.clientWidth,
              canvas.clientHeight,
              s.quality,
              s.panel,
              b.level,
              b.stage,
              b.alloy,
              b.time,
            ].join()
          : "";
        if (id && id === frozen) {
          fpsAt = 0;
          count = 0;
          raf = requestAnimationFrame(frame);
          return;
        }
        frozen = id;
        arena.render(b, visualTime, s.view, s.quality, s.auto);
        if (warmup > 0) {
          warmup--;
          fpsAt = 0;
          count = 0;
        }
        if (!fpsAt) fpsAt = now;
        count++;
        if (now - fpsAt >= 2500) {
          s.fps = Math.round((count * 1000) / (now - fpsAt));
          if (s.quality === "Automática" && !s.flat) {
            fastSamples = s.fps > 54 ? fastSamples + 1 : 0;
            if (s.fps < 26 && s.auto > 0) {
              s.auto--;
              warmup = 6;
            } else if (fastSamples >= 3 && s.auto < 2) {
              s.auto++;
              warmup = 6;
              fastSamples = 0;
            }
          }
          count = 0;
          fpsAt = now;
        }
        if (hud === 0 || (s.started && now - hud > 92)) {
          hud = now;
          update();
        }
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }
  void mount();
  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    arena?.dispose();
    window.removeEventListener("keydown", key);
    document.removeEventListener("visibilitychange", hide);
    canvas.removeEventListener("wheel", wheel);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("lostpointercapture", up);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
    if (s.audio) {
      void s.audio.close();
      delete s.audio;
    }
  };
}
