import { useEffect, useState, useRef, useReducer, type ReactNode } from "react";
import {
  Anvil,
  Castle,
  Shield,
  Settings,
  Pause,
  Play,
  Target,
  Zap,
  MapPin,
  Trophy,
  Skull,
  Swords,
  Crosshair,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  X,
  Check,
  ChevronsRight,
  RotateCcw,
  Orbit,
  HeartPulse,
  Flame,
  Sparkles,
  BookOpen,
  Boxes,
  ChevronRight,
} from "lucide-react";
import { Session, attach } from "./session";
import {
  modules,
  perks,
  stages,
  levelCost,
  type Mod,
  type Mode,
  type Priority,
  type Battle,
} from "../lib/tower-game";
import type { Quality } from "./arena";
const pad = (n: number) => String(n).padStart(2, "0");
function Meter({ value, icon, kind }: { value: number; icon: ReactNode; kind: string }) {
  return (
    <div className={"meter " + kind}>
      {icon}
      <div>
        <i style={{ width: value + "%" }} />
        <strong>
          {Math.ceil(value)} <span>/ 100</span>
        </strong>
      </div>
    </div>
  );
}
function Resources({ b }: { b: Battle }) {
  return (
    <div className="resources">
      <span title="Créditos">
        <i className="coin" />
        {b.coins}
      </span>
      <span title="Liga arcana">
        <i className="alloy" />
        {b.alloy}
      </span>
    </div>
  );
}
function Dock({ s }: { s: Session }) {
  const b = s.game;
  return (
    <nav aria-label="Comando">
      <button onClick={() => s.open("Forja")}>
        <Anvil />
        <span>Forja</span>
      </button>
      <button onClick={() => s.open("Módulos")}>
        <Castle />
        <span>Módulos</span>
      </button>
      <button
        className={"primary " + (s.started ? "pulse" : "")}
        disabled={!s.ready || (s.started && b.cooldown > 0)}
        onClick={() => s.action()}
      >
        {!s.started ? <Swords /> : <Orbit />}
        {!s.ready
          ? "Carregando"
          : !s.started
            ? "Iniciar cerco"
            : b.cooldown > 0
              ? "Pulso · " + Math.ceil(b.cooldown) + "s"
              : "Pulso arcano"}
      </button>
      <button onClick={() => s.open("Energia")}>
        <Zap />
        <span>Energia</span>
      </button>
      <button onClick={() => s.open("Mira")}>
        <Crosshair />
        <span>Mira</span>
      </button>
    </nav>
  );
}
const slots = ["Sudeste", "Nordeste", "Noroeste", "Sudoeste"];
function Workshop({ s }: { s: Session }) {
  const b = s.game;
  const [i, slot] = useState(s.slot);
  const current = b.sockets[i];
  const build = (k: Mod | null) => {
    if (b.build(i, k)) {
      s.tone(155, 610, 0.15);
      s.update();
    }
  };
  return (
    <>
      <div className="slots">
        {slots.map((label, j) => (
          <button
            key={label}
            className={i === j ? "chosen" : ""}
            onClick={() => {
              s.slot = j;
              slot(j);
            }}
          >
            <b>{label}</b>
            {b.sockets[j] ? modules[b.sockets[j]!.kind][0] : "Livre"}
          </button>
        ))}
      </div>
      {current ? (
        <>
          <p>{modules[current.kind][2]}</p>
          <p>
            Nível {current.level} · Calor {Math.floor(current.heat)}%{" "}
            {current.lock > 0 ? " · Inativo por " + Math.ceil(current.lock) + "s" : ""}
          </p>
          <button
            className="row"
            disabled={b.alloy < modules[current.kind][1]}
            onClick={() => build(current.kind)}
          >
            <Plus /> Evoluir{" "}
            <em>
              <i className="alloy" />
              {modules[current.kind][1]}
            </em>
          </button>
          <button className="row" onClick={() => build(null)}>
            <X />
            Desmontar
            <em>
              <i className="alloy" />+{Math.floor((modules[current.kind][1] * current.level) / 2)}
            </em>
          </button>
        </>
      ) : (
        <>
          <p>Use liga arcana para construir. Toque em + na arena para escolher a plataforma.</p>
          {(Object.keys(modules) as Mod[]).map((k) => {
            const [name, cost, desc, , , energy] = modules[k];
            return (
              <button className="row" key={k} onClick={() => build(k)} disabled={b.alloy < cost}>
                <Boxes />
                <span>
                  <b>{name}</b>
                  <small>
                    {desc} {energy > 0 ? "· " + energy + " EN" : ""}
                  </small>
                </span>
                <em>
                  <i className="alloy" />
                  {cost}
                </em>
              </button>
            );
          })}
        </>
      )}
    </>
  );
}
function Panel({ s }: { s: Session }) {
  const b = s.game,
    level = b.choices.length > 0,
    over = b.over,
    panel = s.panel;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const close = () => s.open(null);
  const change = () => {
    s.tone(330, 550);
    s.update();
  };
  const title = over
    ? "Torre destruída"
    : level
      ? "Escolha uma melhoria"
      : panel === "Pausa"
        ? "Cerco pausado"
        : panel === "Guia"
          ? "Como jogar"
          : panel;
  const shop = panel === "Forja" || panel === "Módulos";
  return (
    <dialog
      ref={ref}
      aria-label={title ?? ""}
      onCancel={(e) => e.preventDefault()}
      onClick={(e) => {
        if (e.target === ref.current && !over && !level) close();
      }}
    >
      <section>
        <div className="sub">
          {level ? "Nível " + b.level : over ? "Fim do cerco" : "Eternal Tower"}
          <i />
        </div>
        <h2>{title}</h2>
        {!level && !over && (
          <button aria-label="Fechar" className="close" onClick={close}>
            <X />
          </button>
        )}
        {shop && <Resources b={b} />}
        <div className="scroll">
          {over && (
            <>
              <p>
                Horda {pad(b.wave)} · {b.kills} {b.kills === 1 ? "abate" : "abates"} · Recorde da
                sessão {pad(s.best)}
              </p>
              <button className="primary" onClick={() => s.action()}>
                <RotateCcw />
                Jogar novamente
              </button>
            </>
          )}
          {level &&
            b.choices.map((k) => (
              <button
                key={k}
                className={"row tier" + perks[k][2]}
                onClick={() => {
                  b.select(k);
                  change();
                }}
              >
                <Sparkles />
                <span>
                  <small>{["", "Comum", "Avançada", "Especial"][perks[k][2]]}</small>
                  <b>{perks[k][0]}</b>
                  <small>{perks[k][1]}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          {panel === "Pausa" && (
            <>
              <p>
                Horda {b.wave} · {b.kills} {b.kills === 1 ? "abate" : "abates"} ·{" "}
                {Math.floor(b.time / 60)}min {pad(Math.floor(b.time) % 60)}s
              </p>
              <button className="row" onClick={() => s.open("Guia")}>
                <BookOpen /> Como jogar
              </button>
              <button className="primary" onClick={close}>
                <Play />
                Continuar
              </button>
            </>
          )}
          {panel === "Guia" && (
            <>
              <p>
                A torre atira sozinha. Use o pulso para atingir toda a horda e atordoar as
                criaturas. A recarga leva 8 segundos.
              </p>
              <p>
                Cada abate rende 15 créditos. Complete uma horda para ganhar mais 25 créditos e 5 de
                liga. Gaste créditos na forja e liga em módulos.
              </p>
              <p>
                Combine Tesla e criocristal para congelar grupos. Outras fusões usam fogo com
                gravidade ou artilharia, drones com Tesla e laser com criocristal.
              </p>
              <p>
                Arraste a arena para mover a câmera. Use a roda ou dois dedos para o zoom. P pausa e
                Espaço ativa o pulso.
              </p>
              <p>
                As melhorias valem até a destruição da torre. O recorde dura até recarregar a
                página.
              </p>
              <button className="primary" onClick={close}>
                Entendi
              </button>
            </>
          )}
          {panel === "Forja" && (
            <>
              <p>
                Dano {Math.round(b.damage * b.damageScale)} · {b.rate.toFixed(2)} disparos/s ·{" "}
                {b.xp}/{levelCost(b.level)} XP
              </p>
              {(
                [
                  ["damage", "Potência", "+10 de dano base", Flame],
                  ["rate", "Cadência", "+0,30 disparos por segundo", ChevronsRight],
                  ["repair", "Reparo", "Recupera até 30 de vida", HeartPulse],
                ] as const
              ).map(([k, label, desc, Icon]) => (
                <button
                  className="row"
                  key={k}
                  disabled={b.coins < b.cost(k) || (k === "repair" && b.health >= 100)}
                  onClick={() => {
                    b.buy(k);
                    change();
                  }}
                >
                  <Icon />
                  <span>
                    <b>{label}</b>
                    <small>{desc}</small>
                  </span>
                  <em>
                    <i className="coin" />
                    {b.cost(k)}
                  </em>
                </button>
              ))}
              {Object.keys(b.buffs).length > 0 && (
                <p>
                  Melhorias ativas ·{" "}
                  {Object.keys(b.buffs)
                    .map((k) => perks[k as keyof typeof perks][0])
                    .join(", ")}
                </p>
              )}
            </>
          )}
          {panel === "Módulos" && <Workshop s={s} />}
          {panel === "Energia" && (
            <>
              <p>
                Direcione a energia da fortaleza. Ao atingir 100% de calor, o módulo para por 3
                segundos.
              </p>
              {(["Ataque", "Defesa", "Regeneração"] as Mode[]).map((k, i) => (
                <button
                  className={"row " + (b.mode === k ? "chosen" : "")}
                  key={k}
                  onClick={() => {
                    b.mode = k;
                    change();
                  }}
                >
                  <Zap />
                  <span>
                    <b>{k}</b>
                    <small>
                      {
                        [
                          "+15% de dano",
                          "Reduz o dano recebido em 45%",
                          "Converte 4 de energia em 4 de vida por segundo",
                        ][i]
                      }
                    </small>
                  </span>
                  {b.mode === k && <Check />}
                </button>
              ))}
              <p>
                Núcleo · {Math.floor(b.core.heat)}% de calor · {Math.floor(b.shield)} de escudo
              </p>
              {b.sockets.map(
                (m, i) =>
                  m && (
                    <p key={i}>
                      {slots[i]} · {modules[m.kind][0]} · {Math.floor(m.heat)}% de calor{" "}
                      {m.lock > 0 ? "· inativo" : ""}
                    </p>
                  ),
              )}
              {b.synergies.map((name) => (
                <p key={name}>{name}</p>
              ))}
            </>
          )}
          {panel === "Mira" && (
            <>
              <p>Prioridade para o núcleo e as armas de mira livre.</p>
              {(["Próximo", "Forte", "Distante"] as Priority[]).map((k, i) => (
                <button
                  key={k}
                  className={"row " + (b.priority === k ? "chosen" : "")}
                  onClick={() => {
                    b.priority = k;
                    change();
                  }}
                >
                  <Target />
                  <span>
                    <b>{k}</b>
                    <small>
                      {
                        [
                          "Foque a ameaça mais próxima.",
                          "Mire na criatura com mais vida.",
                          "Intercepte as criaturas mais distantes.",
                        ][i]
                      }
                    </small>
                  </span>
                  {b.priority === k && <Check />}
                </button>
              ))}
            </>
          )}
          {panel === "Opções" && (
            <>
              <button className="row" onClick={() => s.open("Guia")}>
                <BookOpen /> Como jogar <ChevronRight />
              </button>
              <button
                className="row"
                onClick={() => {
                  s.sound = !s.sound;
                  change();
                }}
              >
                {s.sound ? <Volume2 /> : <VolumeX />} Som {s.sound ? "ligado" : "desligado"}
              </button>
              <p>
                {s.flat ? "Modo compatível 2D" : "Qualidade gráfica"} · {s.fps || "–"} FPS
              </p>
              {!s.flat && (
                <div className="slots">
                  {(["Automática", "Baixa", "Média", "Alta", "Ultra"] as Quality[]).map((q) => (
                    <button
                      key={q}
                      className={s.quality === q ? "chosen" : ""}
                      onClick={() => {
                        s.quality = q;
                        change();
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
              <button className="primary" onClick={close}>
                Voltar ao campo
              </button>
            </>
          )}
        </div>
      </section>
    </dialog>
  );
}
export function Siege() {
  const [s] = useState(() => new Session());
  const [, update] = useReducer((n: number) => n + 1, 0);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => attach(s, canvas.current!, update), [s]);
  const b = s.game;
  const blocked = [b.core, ...b.sockets].filter((m) => m && m.lock > 0).length;
  const boss = b.enemies.active.find((e) => ["titan", "boss", "elite"].includes(e.kind));
  return (
    <main className="siege">
      <canvas ref={canvas} aria-label="Campo de batalha do Vale das Ruínas" />
      <div className={"vignette " + (b.hurt > 0 ? "hurt" : "")} />
      <header>
        <div className="vitals">
          <div className="badge">
            <img src="/favicon.svg" alt="" />
            <span>NV. {b.level}</span>
          </div>
          <div className="bars">
            <h1>{stages[b.stage]}</h1>
            <Meter icon={<Shield />} kind="health" value={b.health} />
            <Meter icon={<Zap />} kind="energy" value={b.energy} />
            <div className="xp">
              <i style={{ width: (100 * b.xp) / levelCost(b.level) + "%" }} />
            </div>
          </div>
        </div>
        <div className="wave">
          <div className="ornament">
            <i />
            <Swords />
            <i />
          </div>
          <strong>
            Horda <b>{pad(b.wave)}</b>
          </strong>
          <div className="pips">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} className={i <= (b.wave - 1) % 10 ? "filled" : ""} />
            ))}
          </div>
        </div>
        <div className="right">
          <Resources b={b} />
          <button className="square" aria-label="Opções" onClick={() => s.open("Opções")}>
            <Settings />
          </button>
          <button
            className="square"
            aria-label={s.started ? "Pausar" : "Como jogar"}
            onClick={() => s.pause()}
          >
            {s.started ? <Pause fill="currentColor" /> : <BookOpen />}
          </button>
        </div>
      </header>
      {(blocked > 0 || b.energy < 7) && (
        <button className="warning" onClick={() => s.open("Energia")}>
          <Zap />
          {b.energy < 7
            ? "Energia baixa"
            : blocked === 1
              ? "1 módulo inativo"
              : blocked + " módulos inativos"}
        </button>
      )}
      {boss && (
        <div className="boss">
          {boss.kind === "titan"
            ? "Colosso"
            : boss.kind === "boss"
              ? "Guardião do abismo"
              : "Elite"}{" "}
          · {Math.ceil((boss.hp / boss.max) * 100)}%
          <i style={{ width: (100 * boss.hp) / boss.max + "%" }} />
        </div>
      )}
      {b.breakClock > 0 && <div className="next">Horda vencida · +25 créditos · +5 liga</div>}
      <aside>
        <button aria-label="Aumentar zoom" onClick={() => s.zoom(1.13)}>
          <Plus />
        </button>
        <button
          aria-label="Centralizar"
          onClick={() => {
            s.view = { x: 0, z: 0, zoom: 1 };
          }}
        >
          <Crosshair />
        </button>
        <button aria-label="Diminuir zoom" onClick={() => s.zoom(0.885)}>
          <Minus />
        </button>
      </aside>
      <footer>
        <div className="zone">
          <div>
            <MapPin />
            Vale das Ruínas
          </div>
          <span>
            <Skull />
            {b.kills} {b.kills === 1 ? "abate" : "abates"} <Trophy />
            {pad(s.best)}
          </span>
        </div>
        <Dock s={s} />
        <div className="pace">
          <button
            className="square"
            aria-label="Alternar som"
            onClick={() => {
              s.sound = !s.sound;
              s.tone(380, 600);
              update();
            }}
          >
            {s.sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className="square"
            aria-label="Alterar velocidade"
            onClick={() => {
              s.speed = s.speed === 1 ? 2 : 1;
              update();
            }}
          >
            <ChevronsRight />
            {s.speed}×
          </button>
        </div>
      </footer>
      {(s.panel || b.over || b.choices.length > 0) && (
        <Panel key={s.panel ?? (b.over ? "over" : b.level)} s={s} />
      )}
    </main>
  );
}
