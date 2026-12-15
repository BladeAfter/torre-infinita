import { useEffect, useState, useRef, useReducer } from "react";
import { Painting } from "./Painting";
import goldBullion from "../assets/gold-transparent.webp.asset.json";
import tonGram from "../assets/ton-transparent.webp.asset.json";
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
function Meter({ value, kind }: { value: number; kind: string }) {
  return (
    <div className={"meter " + kind}>
      <div>
        <i style={{ width: value + "%" }} />
        <strong>
          {kind === "health" ? "Vida" : "Energia"} {Math.ceil(value)} <span>/ 100</span>
        </strong>
      </div>
    </div>
  );
}
function Resources({ b }: { b: Battle }) {
  return (
    <div className="resources">
      <span className="resource-card resource-gold" title="Gold · Créditos" aria-label={`Gold: ${b.coins}`}>
        <img className="painting" src={goldBullion.url} alt="" width={26} height={26} draggable={false} />
        <span className="resource-copy"><small>Gold</small><strong>{b.coins}</strong></span>
      </span>
      <span className="resource-card resource-ton" title="Ton · Liga arcana" aria-label={`Ton: ${b.alloy}`}>
        <img className="painting" src={tonGram.url} alt="" width={26} height={26} draggable={false} />
        <span className="resource-copy"><small>Ton</small><strong>{b.alloy}</strong></span>
      </span>
    </div>
  );
}
function Dock({ s }: { s: Session }) {
  const b = s.game;
  return (
    <nav aria-label="Comando">
      <button onClick={() => s.open("Forja")}>
        <Painting name="forge" />
        <span>Forja</span>
      </button>
      <button onClick={() => s.open("Módulos")}>
        <Painting name="citadel" />
        <span>Módulos</span>
      </button>
      <button
        className={s.started ? "command pulse" : "command start"}
        disabled={!s.ready || (s.started && b.cooldown > 0)}
        onClick={() => s.action()}
      >
        <Painting name={s.started ? "pulse" : "siege"} />
        <span>
          {!s.ready
            ? "Carregando"
            : !s.started
              ? "Iniciar cerco"
              : b.cooldown > 0
                ? "Pulso · " + Math.ceil(b.cooldown) + "s"
                : "Pulso arcano"}
        </span>
      </button>
      <button onClick={() => s.open("Energia")}>
        <Painting name="electricity" />
        <span>Energia</span>
      </button>
      <button onClick={() => s.open("Mira")}>
        <Painting name="sight" />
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
            <Painting name={current.kind} /> Evoluir{" "}
            <em>
              <Painting name="alloy" />
              {modules[current.kind][1]}
            </em>
          </button>
          <button className="row" onClick={() => build(null)}>
            Desmontar
            <em>
              <Painting name="alloy" />+{Math.floor((modules[current.kind][1] * current.level) / 2)}
            </em>
          </button>
        </>
      ) : (
        <>
          <p>
            Use liga arcana para construir. Toque nas bases iluminadas da arena para escolher a
            plataforma.
          </p>
          {(Object.keys(modules) as Mod[]).map((k) => {
            const [name, cost, desc, , , energy] = modules[k];
            return (
              <button
                className="row module"
                key={k}
                onClick={() => build(k)}
                disabled={b.alloy < cost}
              >
                <Painting name={k} />
                <span>
                  <b>{name}</b>
                  <small>
                    {desc} {energy > 0 ? energy + " EN" : ""}
                  </small>
                </span>
                <em>
                  <Painting name="alloy" />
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
            Fechar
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
                Jogar novamente
              </button>
            </>
          )}
          {level &&
            b.choices.map((k) => (
              <button
                key={k}
                className={"row perk tier" + perks[k][2]}
                onClick={() => {
                  b.select(k);
                  change();
                }}
              >
                <Painting name={k === "pierce" ? "rate" : k} />
                <span>
                  <small>{["", "Comum", "Avançada", "Especial"][perks[k][2]]}</small>
                  <b>{perks[k][0]}</b>
                  <small>{perks[k][1]}</small>
                </span>
              </button>
            ))}
          {panel === "Pausa" && (
            <>
              <p>
                Horda {b.wave} · {b.kills} {b.kills === 1 ? "abate" : "abates"} ·{" "}
                {Math.floor(b.time / 60)}min {pad(Math.floor(b.time) % 60)}s
              </p>
              <button className="row" onClick={() => s.open("Guia")}>
                Como jogar
              </button>
              <button className="primary" onClick={close}>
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
                  ["damage", "Potência", "+10 de dano base", "damage"],
                  ["rate", "Cadência", "+0,30 disparos por segundo", "rate"],
                  ["repair", "Reparo", "Recupera até 30 de vida", "restore"],
                ] as const
              ).map(([k, label, desc, painting]) => (
                <button
                  className="row module"
                  key={k}
                  disabled={b.coins < b.cost(k) || (k === "repair" && b.health >= 100)}
                  onClick={() => {
                    b.buy(k);
                    change();
                  }}
                >
                  <Painting name={painting} />
                  <span>
                    <b>{label}</b>
                    <small>{desc}</small>
                  </span>
                  <em>
                    <Painting name="gold" />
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
                  <Painting
                    name={({ Ataque: "power", Defesa: "ward", Regeneração: "repair" } as const)[k]}
                  />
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
                  {b.mode === k && <em>Ativo</em>}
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
                  <Painting
                    name={({ Próximo: "sight", Forte: "cannon", Distante: "shell" } as const)[k]}
                  />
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
                  {b.priority === k && <em>Ativo</em>}
                </button>
              ))}
            </>
          )}
          {panel === "Opções" && (
            <>
              <button className="row" onClick={() => s.open("Guia")}>
                Como jogar
              </button>
              <button
                className="row"
                onClick={() => {
                  s.sound = !s.sound;
                  change();
                }}
              >
                Som {s.sound ? "ligado" : "desligado"}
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
            <Painting name="citadel" />
            <span>NV. {b.level}</span>
          </div>
          <div className="bars">
            <h1>{stages[b.stage]}</h1>
            <Meter kind="health" value={b.health} />
            <Meter kind="energy" value={b.energy} />
            <div className="xp">
              <i style={{ width: (100 * b.xp) / levelCost(b.level) + "%" }} />
            </div>
          </div>
        </div>
        <div className="wave">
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
            Opções
          </button>
          <button
            className="square"
            aria-label={s.started ? "Pausar" : "Como jogar"}
            onClick={() => s.pause()}
          >
            {s.started ? "Pausar" : "Guia"}
          </button>
        </div>
      </header>
      {(blocked > 0 || b.energy < 7) && (
        <button className="warning" onClick={() => s.open("Energia")}>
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
          Mais
        </button>
        <button
          aria-label="Centralizar"
          onClick={() => {
            s.view = { x: 0, z: 0, zoom: 1 };
          }}
        >
          Centro
        </button>
        <button aria-label="Diminuir zoom" onClick={() => s.zoom(0.885)}>
          Menos
        </button>
      </aside>
      <footer>
        <div className="zone">
          <div>
            <Painting name="valley" />
            Vale das Ruínas
          </div>
          <span>
            {b.kills} {b.kills === 1 ? "abate" : "abates"} · Recorde {pad(s.best)}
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
            {s.sound ? "Som ligado" : "Sem som"}
          </button>
          <button
            className="square"
            aria-label="Alterar velocidade"
            onClick={() => {
              s.speed = s.speed === 1 ? 2 : 1;
              update();
            }}
          >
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
