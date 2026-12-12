import * as T from "three";
import { Batch, citadel, creature, effects, ground, landscape, randomSource } from "./art";
import type { Battle } from "../lib/tower-game";

export type View = { zoom: number; x: number; z: number };
export type Quality = "Automática" | "Baixa" | "Média" | "Alta" | "Ultra";
export function createArena(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-15, 15, 10, -10, 0.1, 95);
  const fixed = new Batch(scene, true),
    dynamic = new Batch(scene);
  const disposeFloor = ground(scene),
    fires = landscape(fixed);
  // On lighter presets re-use the color AND depth of stationary 3D geometry.
  // Reproject on camera changes. Actors can still pass behind trees or columns.
  for (const mesh of scene.children) mesh.layers.set(1);
  const target = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) });
  const uniforms = {
    terrain: { value: target.texture },
    depthMap: { value: target.depthTexture },
    dusk: { value: 0 },
  };
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 coord;
    void main(){ coord=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,
      fragmentShader: `varying vec2 coord;
    uniform sampler2D terrain;
    uniform sampler2D depthMap;
    uniform float dusk;
    void main(){
      gl_FragDepth=texture2D(depthMap,coord).x;
      vec3 base=texture2D(terrain,coord).rgb;
      gl_FragColor=vec4(base*mix(vec3(1.),vec3(.37,.53,.84),dusk),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
  scene.add(backdrop);
  let snapshot = "";
  const invalidate = () => {
    snapshot = "";
    prev = "";
  };
  canvas.addEventListener("webglcontextrestored", invalidate);
  const sun = new T.DirectionalLight(0xffdfaf, 2.28);
  sun.position.set(-9, 15, 6);
  Object.assign(sun.shadow.camera, {
    near: 0.5,
    far: 47,
    left: -18,
    right: 18,
    top: 18,
    bottom: -18,
  });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.026;
  sun.shadow.mapSize.set(1536, 1536);
  const sky = new T.HemisphereLight(0xb4d6ff, 0xa886ae, 1.65),
    rim = new T.DirectionalLight(0x7dcaff, 1.4);
  rim.position.set(2, 5, -9);
  const aura = new T.PointLight(0x18daff, 17, 6);
  const torches = fires.slice(-4).map((p) => {
    const l = new T.PointLight(0xff7929, 3, 3.3);
    l.position.set(p.x, p.y + 0.36, p.z);
    scene.add(l);
    return l;
  });
  scene.add(sun, sky, rim, aura);
  for (const light of [sun, sky, rim, aura, ...torches]) light.layers.enableAll();
  scene.background = new T.Color(0x192e4c);
  scene.fog = new T.FogExp2(0x345779, 0.008);
  camera.position.set(0, 28, 23);
  camera.lookAt(0, 0, 0);
  const rand = randomSource(65);
  const motes = Array.from(
    { length: 165 },
    () => [rand() * 34 - 17, rand() * 5, rand() * 26 - 13] as const,
  );
  let prev = "",
    width = 0,
    height = 0,
    detail = 2;
  function render(game: Battle, t: number, v: View, q: Quality, auto: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const key = [w, h, q, auto].join();
    if (key !== prev) {
      prev = key;
      detail = q === "Automática" ? auto : ["Baixa", "Média", "Alta", "Ultra"].indexOf(q);
      renderer.setPixelRatio(Math.min(devicePixelRatio, [0.78, 1, 1.45, 2][detail]!));
      renderer.setSize(w, h, false);
      renderer.shadowMap.enabled = detail > 0;
      renderer.shadowMap.type = detail === 3 ? T.PCFSoftShadowMap : T.PCFShadowMap;
      sun.castShadow = detail > 0;
      sun.shadow.radius = detail === 3 ? 3 : 1;
      torches.forEach((l) => (l.visible = detail > 1));
      height = Math.max(20.8, Math.min(32, (22 * h) / w));
      width = (height * w) / h;
    }
    camera.left = -width / 2 / v.zoom;
    camera.right = width / 2 / v.zoom;
    camera.top = height / 2 / v.zoom;
    camera.bottom = -camera.top;
    camera.position.set(v.x, 28 + 1.15, 23 + v.z);
    camera.updateProjectionMatrix();
    const night = (1 - Math.cos(game.time * 0.055)) * 0.5;
    sun.intensity = 2.13 - night * 1.65;
    sky.intensity = 1.54 - night * 0.4;
    aura.position.set(0, 4 + game.stage * 0.135, 0);
    aura.intensity = 16 + 4 * Math.sin(t * 3);
    torches.forEach((l, i) => (l.intensity = 3.6 + Math.sin(i + t * 12)));
    dynamic.reset();
    citadel(dynamic, game, t, v.zoom < 0.85 ? 0 : detail);
    for (const e of game.enemies.active) creature(dynamic, e, t);
    effects(
      dynamic,
      game,
      detail,
      (x, z) => Math.abs(x - v.x) < camera.right + 3 && Math.abs(z - v.z) * 0.77 < camera.top + 5,
    );
    const flash =
      detail >= 2 && game.effects.active.find((f) => f.type === "blast" && f.life > 0.5);
    if (flash) {
      aura.position.set(flash.x, 1.6, flash.z);
      aura.color.setHex(0xff9228);
      aura.intensity = 48 * (flash.life - 0.5);
    } else aura.color.setHex(0x18daff);
    fires.forEach(({ x, y, z }, i) => {
      const h = 0.42 + 0.13 * Math.sin(i + t * 9);
      dynamic.put("gem", 0xff8222, x, y + 0.22, z, 0.18, h, 0.18, t, 0, 0.16, "lit");
      dynamic.put("gem", 0xffed8d, x, y + 0.21, z + 0.05, 0.13, h * 0.78, 0.135, t, 0, -0.2, "lit");
      dynamic.glow(x, y + 0.2, z, 0xff7215, 1.4);
    });
    const rain = game.wave % 4 === 3;
    for (let i = 0; i < [36, 73, 115, 165][detail]!; i++) {
      const [x, y, z] = motes[i]!;
      if (rain)
        dynamic.put(
          "box",
          0xabbed1,
          x,
          5 - ((y + t * 8) % 5),
          z,
          0.016,
          0.38,
          0.016,
          0,
          0,
          -0.27,
          "lit",
        );
      else {
        const u = x + Math.sin(t * 0.5 + i),
          v = (y + t * 0.22) % 5;
        dynamic.put(
          "gem",
          i % 2 ? 0xffd68c : 0x7df5ff,
          u,
          v,
          z,
          0.028,
          0.035,
          0.027,
          0,
          0,
          0,
          "lit",
        );
        dynamic.glow(u, v, z, i % 2 ? 0xffae36 : 0x43e9ff, 0.38);
      }
    }
    dynamic.flush();
    const cached = detail < 2;
    backdrop.visible = cached;
    renderer.shadowMap.autoUpdate = !cached;
    if (cached) {
      const id = [key, v.x, v.z, v.zoom].join();
      if (id !== snapshot) {
        snapshot = id;
        camera.layers.set(1);
        target.setSize(canvas.width, canvas.height);
        renderer.setRenderTarget(target);
        renderer.shadowMap.needsUpdate = true;
        sun.intensity = 2.13;
        sky.intensity = 1.54;
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        sun.intensity = 2.13 - night * 1.65;
        sky.intensity = 1.54 - night * 0.4;
      }
      camera.layers.set(0);
      uniforms.dusk.value = night;
    } else {
      camera.layers.enable(1);
      snapshot = "";
    }
    renderer.render(scene, camera);
  }
  return {
    render,
    dispose() {
      canvas.removeEventListener("webglcontextrestored", invalidate);
      target.dispose();
      backdrop.material.dispose();
      backdrop.geometry.dispose();
      fixed.dispose();
      dynamic.dispose();
      disposeFloor();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
