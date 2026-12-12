import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronRight, CircleHelp, Coins, Crosshair, Heart, Infinity as InfinityIcon, Layers3, Minus, Pause, Play, Plus, RotateCcw, Shield, Sparkles, Swords, Trophy, X, Zap } from "lucide-react";
import { buyUpgrade, newGame, pulse, tickGame, upgradeCost, type Game, type Upgrade } from "../lib/tower-game";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Torre Infinita — Defenda. Evolua. Resista." },
    { name: "description", content: "Defenda sua torre contra ondas infinitas de inimigos. Compre melhorias e sobreviva o máximo que conseguir." },
    { property: "og:title", content: "Torre Infinita" },
    { property: "og:description", content: "Uma torre. Infinitas ondas. Até quando você consegue resistir?" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Arena({ game, active }: { game: Game; active: boolean }) {
  const surface = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ z: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const zoom = useCallback((factor: number, px = 300, py = 280) => setView(v => {
    const z = Math.min(2.2, Math.max(0.75, v.z * factor));
    const k = z / v.z;
    return { z, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
  }), []);
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
      zoom(Math.exp(-delta * 0.0015), (event.clientX - rect.left) * 600 / rect.width, (event.clientY - rect.top) * 560 / rect.height);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [zoom]);
  const enemies = active ? game.enemies : Array.from({ length: 6 }, (_, i) => ({ id: i, angle: i * 1.05, distance: 175 + i % 2 * 25, hp: 40, maxHp: 40 }));
  return <div className="arena-wrap">
    <div className="arena" ref={surface} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }} onPointerUp={e => pointers.current.delete(e.pointerId)} onPointerCancel={e => pointers.current.delete(e.pointerId)} onPointerMove={e => {
      const old = pointers.current.get(e.pointerId); if (!old) return;
      const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
      const rect = e.currentTarget.getBoundingClientRect();
      if (other) { const before = Math.hypot(old.x - other.x, old.y - other.y); const after = Math.hypot(e.clientX - other.x, e.clientY - other.y); if (before > 0) zoom(after / before, ((e.clientX + other.x) / 2 - rect.left) * 600 / rect.width, ((e.clientY + other.y) / 2 - rect.top) * 560 / rect.height); }
      else setView(v => ({ ...v, x: v.x + (e.clientX - old.x) * 600 / rect.width, y: v.y + (e.clientY - old.y) * 560 / rect.height }));
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }}>
      <svg viewBox="0 0 600 560" role="img" aria-label={`Arena de defesa com ${active ? game.enemies.length : 6} inimigos e uma torre central`}>
        <defs><radialGradient id="aura"><stop stopColor="var(--mint)" stopOpacity=".14" /><stop offset="1" stopColor="var(--mint)" stopOpacity="0" /></radialGradient><linearGradient id="crystal" x2="1" y2="1"><stop stopColor="var(--mint)" /><stop offset="1" stopColor="var(--aqua)" /></linearGradient></defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.z})`}>
          <ellipse cx="300" cy="310" rx="245" ry="185" fill="url(#aura)" />
          <g className="ground-rings"><ellipse cx="300" cy="310" rx="220" ry="155" /><ellipse cx="300" cy="310" rx="165" ry="116" /><ellipse cx="300" cy="310" rx="105" ry="74" /><path d="M80 310H520 M300 155V465 M144 200L456 420 M144 420L456 200" /></g>
          {enemies.map(enemy => { const x = 300 + Math.cos(enemy.angle) * enemy.distance; const y = 310 + Math.sin(enemy.angle) * enemy.distance * 0.7; return <g key={enemy.id} transform={`translate(${x} ${y})`} className="enemy"><ellipse cy="16" rx="17" ry="6" className="enemy-shadow" /><path d="M-13 1L0 -13L13 1L0 15Z" className="enemy-body" /><path d="M-6 -1L0 -7L6 -1L0 6Z" className="enemy-core" /><path d="M-13 0L-19 -7M13 0L19 -7M-10 7L-17 14M10 7L17 14" className="enemy-legs" /><rect x="-13" y="-23" width="26" height="3" rx="1.5" className="enemy-health-bg" /><rect x="-13" y="-23" width={26 * enemy.hp / enemy.maxHp} height="3" rx="1.5" className="enemy-health" /></g>; })}
          {active && game.target !== null && game.shotClock < 0.15 && <line x1="300" y1="210" x2={300 + Math.cos(game.target) * 170} y2={310 + Math.sin(game.target) * 119} className="laser" />}
          {active && game.pulseCooldown > 7.4 && <ellipse cx="300" cy="310" rx={80 + (8 - game.pulseCooldown) * 300} ry={55 + (8 - game.pulseCooldown) * 200} className="pulse-ring" />}
          <ellipse cx="300" cy="334" rx="72" ry="28" className="tower-shadow" />
          <path d="M235 311L300 279L365 311L300 345Z" className="pedestal-top" /><path d="M235 311L300 345V363L235 329Z" className="pedestal-left" /><path d="M300 345L365 311V329L300 363Z" className="pedestal-right" />
          {[0, 1, 2, 3].map(i => <g key={i} transform={`translate(0 ${-i * 26})`}><path d="M258 287L300 266L342 287L300 309Z" className="tower-top" /><path d="M258 287L300 309V335L258 313Z" className="tower-left" /><path d="M300 309L342 287V313L300 335Z" className="tower-right" /><path d="M300 310V332" className="tower-seam" /><path d="M267 300L288 311M312 311L333 300" className="tower-detail" /></g>)}
          <path d="M258 182L300 160L342 182L300 206Z" className="crown-top" /><path d="M258 182L300 206V220L258 197Z" className="crown-left" /><path d="M300 206L342 182V197L300 220Z" className="crown-right" />
          <ellipse cx="300" cy="159" rx="38" ry="13" className="crystal-glow" /><path d="M300 111L321 143L300 171L279 143Z" fill="url(#crystal)" /><path d="M300 111V171L279 143Z" className="crystal-light" /><path d="M300 95V83M270 119L261 112M330 119L339 112" className="crystal-rays" />
        </g>
      </svg>
    </div>
    <div className="zoom-tools"><button aria-label="Diminuir zoom" onClick={() => zoom(0.9)}><Minus size={14} /></button><button aria-label="Restaurar visão" onClick={() => setView({ z: 1, x: 0, y: 0 })}><Crosshair size={14} /></button><button aria-label="Aumentar zoom" onClick={() => zoom(1.1)}><Plus size={14} /></button></div>
  </div>;
}

function Index() {
  const [game, setGame] = useState<Game>(newGame);
  const [status, setStatus] = useState<"ready" | "playing" | "paused" | "over">("ready");
  const [best, setBest] = useState(0);
  const [help, setHelp] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  useEffect(() => {
    if (status !== "playing") return;
    let frame = 0; let last = 0; let accumulated = 0;
    const animate = (now: number) => {
      if (last) accumulated += Math.min(now - last, 100); last = now;
      if (accumulated >= 50) { const dt = accumulated / 1000; setGame(g => tickGame(g, dt)); accumulated = 0; }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate); return () => cancelAnimationFrame(frame);
  }, [status]);
  useEffect(() => { if (game.over) setStatus("over"); if (status !== "ready") setBest(b => Math.max(b, game.wave)); }, [game.over, game.wave, status]);
  const start = useCallback(() => { setGame(newGame()); setStatus("playing"); }, []);
  const unleash = useCallback(() => { if (status === "playing") setGame(g => pulse(g)); }, [status]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (help) { if (event.code === "Escape") setHelp(false); return; }
      if (event.code === "KeyP" || event.code === "Escape") { event.preventDefault(); setStatus(s => s === "playing" ? "paused" : s === "paused" ? "playing" : s); }
      if (event.code === "Space" && !(event.target as HTMLElement).closest("button")) { event.preventDefault(); if (status === "ready" || status === "over") start(); else unleash(); }
    };
    window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler);
  }, [status, start, unleash, help]);
  useEffect(() => { const handler = () => { if (document.hidden) setStatus(s => s === "playing" ? "paused" : s); }; document.addEventListener("visibilitychange", handler); return () => document.removeEventListener("visibilitychange", handler); }, []);
  const upgrade = (kind: Upgrade) => { if (status === "playing" || status === "paused") setGame(g => buyUpgrade(g, kind)); };
  return <div className="app-shell">
    <header className="site-header"><a className="brand" href="/" aria-label="Torre Infinita, início"><span className="brand-mark"><Layers3 size={23} /></span><span>torre<span className="brand-light">infinita</span><span className="brand-dot">.</span></span></a><div className="header-right"><span className="small-tag"><span /> SIMPLES DE JOGAR. DIFÍCIL DE PARAR.</span><button className="help-button" onClick={() => { if (status === "playing") setStatus("paused"); setHelp(true); }}><CircleHelp size={17} /> Como jogar</button></div></header>
    <main>
      <section className="intro"><div className="eyebrow"><span /> UMA TORRE. INFINITAS POSSIBILIDADES.</div><h1>Defenda sua torre.<br /><span>Resista ao infinito.</span></h1><p>Enfrente as ondas. Evolua sua defesa. Supere seus limites.</p></section>
      <section className="game-layout" aria-label="Jogo Torre Infinita">
        <aside className="left-column"><div className="stats-card"><div className="card-label"><Swords size={16} /> ONDA ATUAL</div><div className="height-number" data-testid="wave">{String(status === "ready" ? 0 : game.wave).padStart(2, "0")}<span>ondas infinitas</span></div><div className="height-line" /><div className="record-row"><span><Trophy size={16} /> Recorde da sessão</span><strong>{String(best).padStart(2, "0")}</strong></div></div>
          <div className="health-card"><div className="record-row"><span><Heart size={16} /> Vida da torre</span><strong data-testid="health">{game.health}<small> / 100</small></strong></div><div className="health-track"><span style={{ width: `${game.health}%` }} /></div><div className="record-row coin-row"><span><Coins size={16} /> Suas moedas</span><strong data-testid="coins">{game.coins}</strong></div></div>
          <div className="precision-card"><span className="precision-icon"><Shield size={23} /></span><div><strong>Uma boa defesa evolui.</strong><p>Inimigos mais fortes.<br />Uma torre ainda melhor.</p></div></div><div className="session-note"><span /> SÓ MAIS UMA ONDA.</div>
        </aside>
        <div className={`game-board state-${status}`}>
          <div className="board-top"><span className="board-label"><span /> {status === "playing" ? game.breakClock > 0 ? "PRÓXIMA ONDA A CAMINHO" : "DEFESA EM ANDAMENTO" : status === "paused" ? "JOGO PAUSADO" : status === "over" ? "TORRE DESTRUÍDA" : "SUA TORRE ESTÁ ESPERANDO"}</span><div className="board-tools"><button aria-label={status === "paused" ? "Retomar partida" : "Pausar jogo"} disabled={status !== "playing" && status !== "paused"} onClick={() => setStatus(status === "paused" ? "playing" : "paused")}>{status === "paused" ? <Play size={17} /> : <Pause size={17} />}</button></div></div>
          <div className="stars" aria-hidden="true">{Array.from({ length: 32 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 7) % 100}%`, top: `${(i * 23 + 4) % 85}%`, opacity: (i % 3 + 1) * 0.18 }} />)}</div>
          <Arena game={game} active={status !== "ready"} />
          <div className="board-bottom">
            {status === "ready" && <><div className="board-message">Até quando você consegue resistir?</div><button className="primary-button" disabled={!ready} onClick={start}><Play size={17} fill="currentColor" /> Começar a jogar <ChevronRight size={17} /></button><p>ou pressione <kbd>espaço</kbd></p></>}
            {status === "playing" && <><div className="board-message"><span className="auto-dot" /> Sua torre ataca automaticamente</div><button className="primary-button" disabled={game.pulseCooldown > 0} onClick={unleash}><Zap size={18} /> {game.pulseCooldown > 0 ? `Pulso em ${Math.ceil(game.pulseCooldown)}s` : "Liberar pulso"}<ChevronRight size={17} /></button><p>cause dano a todos os inimigos · <kbd>espaço</kbd></p></>}
            {status === "paused" && <><div className="board-message">Uma pausa para planejar.</div><button className="primary-button" onClick={() => setStatus("playing")}><Play size={17} /> Continuar jogo</button><p>Aproveite para melhorar sua torre.</p></>}
            {status === "over" && <><div className="board-message">Onda {game.wave}. A próxima defesa vai além.</div><button className="primary-button" onClick={start}><RotateCcw size={18} /> Jogar novamente</button><p>{game.kills} inimigos derrotados. Não desista.</p></>}
          </div><span className="board-corner">∞</span>
        </div>
        <aside className="right-column"><div className="how-card"><div className="card-label"><Zap size={16} /> EVOLUA SUA DEFESA</div><p className="upgrade-intro">Cada inimigo derrotado rende moedas. Invista para resistir.</p>
          {([{ kind: "damage", title: "Poder de ataque", desc: "+10 de dano por disparo", icon: Crosshair }, { kind: "rate", title: "Disparo rápido", desc: "+0,3 disparos por segundo", icon: Zap }, { kind: "repair", title: "Reparar torre", desc: "Recupere 30 pontos de vida", icon: Heart }] as const).map(({ kind, title, desc, icon: Icon }) => <div className="upgrade-item" key={kind}><div className="upgrade-title"><span className={`upgrade-icon ${kind}`}><Icon size={18} /></span><div><h3>{title}</h3><p>{desc}</p></div></div><button className="upgrade-button" aria-label={`${title} por ${upgradeCost(game, kind)} moedas`} disabled={status === "ready" || status === "over" || game.coins < upgradeCost(game, kind) || (kind === "repair" && game.health === 100)} onClick={() => upgrade(kind)}><span>Melhorar</span><span><Coins size={13} /> {upgradeCost(game, kind)}</span></button></div>)}
          <div className="perfect-tip"><Sparkles size={18} /><span>Seu trunfo: pulso de energia.<br /><strong>40 de dano em todos os inimigos.</strong></span></div></div><div className="perfect-count"><Swords size={18} /><span>Inimigos derrotados</span><strong data-testid="kills">{String(game.kills).padStart(2, "0")}</strong></div></aside>
      </section>
      <section className="game-features"><span><InfinityIcon size={18} /> Ondas sem fim</span><i /><span><Shield size={18} /> Defenda e evolua</span><i /><span><Trophy size={17} /> Supere a si mesmo</span></section><div className="bottom-quote">“A melhor estratégia começa com a próxima tentativa.”<span>CONTINUE RESISTINDO <ArrowUpRight size={13} /></span></div>
    </main>
    <footer><span>Feito para desafiar seus limites.</span><span>torreinfinita <span className="footer-infinity">∞</span> Defenda. Evolua. Recomece.</span><span>Uma pequena torre. Infinitas possibilidades.</span></footer>
    {help && <div className="modal-backdrop"><section className="help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title"><button className="close-modal" aria-label="Fechar instruções" onClick={() => setHelp(false)} autoFocus><X size={20} /></button><span className="eyebrow">DEFENDA. EVOLUA. RESISTA.</span><h2 id="help-title">Como jogar</h2><p>Sua torre dispara automaticamente no inimigo mais próximo. Cada inimigo derrotado rende <strong>15 moedas</strong>; completar uma onda rende mais <strong>25 moedas</strong>.</p><p>Compre melhorias de ataque e velocidade ou repare a torre. Use o <strong>pulso de energia</strong> para causar 40 de dano em todos os inimigos; ele recarrega em 8 segundos.</p><p>Cada inimigo que alcançar a torre tira 10 de vida. As ondas ficam mais difíceis e não têm fim. Ao chegar a zero de vida, tente novamente!</p><p><kbd>espaço</kbd> libera o pulso · <kbd>P</kbd> pausa. Arraste a arena para mover a visão e use a roda do mouse ou dois dedos para aproximar. O recorde dura apenas nesta sessão.</p><button className="primary-button" onClick={() => setHelp(false)}>Entendi <ChevronRight size={17} /></button></section></div>}
  </div>;
}
