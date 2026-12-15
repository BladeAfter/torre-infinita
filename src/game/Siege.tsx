import { useEffect, useState, useRef, useReducer } from "react";
import { Painting } from "./Painting";
import goldBullion from "../assets/gold-transparent.webp.asset.json";
import tonGram from "../assets/ton-transparent.webp.asset.json";
import { Session, attach } from "./session";
import {
  modules,
  perks,
  levelCost,
  type Mod,
  type Mode,
  type Priority,
  type Battle,
} from "../lib/tower-game";
import type { Quality } from "./arena";
import { languageNames, locales, useI18n } from "./i18n";

const pad = (n: number) => String(n).padStart(2, "0");

function Meter({ value, kind }: { value: number; kind: "health" | "energy" }) {
  const { t } = useI18n();
  return (
    <div className={"meter " + kind}>
      <div>
        <i style={{ width: value + "%" }} />
        <strong>
          {t(kind)} {Math.ceil(value)} <span>/ 100</span>
        </strong>
      </div>
    </div>
  );
}

function Resources({ b }: { b: Battle }) {
  const { t } = useI18n();
  return (
    <div className="resources">
      <span className="resource-card resource-gold" title={t("goldCredits")} aria-label={`${t("gold")}: ${b.coins}`}>
        <img className="painting" src={goldBullion.url} alt="" width={26} height={26} draggable={false} />
        <span className="resource-copy"><small>{t("gold")}</small><strong>{b.coins}</strong></span>
      </span>
      <span className="resource-card resource-ton" title={t("alloyCredits")} aria-label={`${t("ton")}: ${b.alloy}`}>
        <img className="painting" src={tonGram.url} alt="" width={26} height={26} draggable={false} />
        <span className="resource-copy"><small>{t("ton")}</small><strong>{b.alloy}</strong></span>
      </span>
    </div>
  );
}

function Dock({ s }: { s: Session }) {
  const { t } = useI18n();
  const b = s.game;
  return (
    <nav aria-label={t("options")}>
      <button onClick={() => s.open("Forja")}>
        <Painting name="forge" />
        <span>{t("forge")}</span>
      </button>
      <button onClick={() => s.open("Módulos")}>
        <Painting name="citadel" />
        <span>{t("modules")}</span>
      </button>
      <button
        className={s.started ? "command pulse" : "command start"}
        disabled={!s.ready || (s.started && b.cooldown > 0)}
        onClick={() => s.action()}
      >
        <Painting name={s.started ? "pulse" : "siege"} />
        <span>
          {!s.ready
            ? t("loading")
            : !s.started
              ? t("startSiege")
              : b.cooldown > 0
                ? t("pulseCooldown", { seconds: Math.ceil(b.cooldown) })
                : t("arcanePulse")}
        </span>
      </button>
      <button onClick={() => s.open("Energia")}>
        <Painting name="electricity" />
        <span>{t("energy")}</span>
      </button>
      <button onClick={() => s.open("Mira")}>
        <Painting name="sight" />
        <span>{t("aim")}</span>
      </button>
    </nav>
  );
}

function Workshop({ s }: { s: Session }) {
  const { t, content } = useI18n();
  const b = s.game;
  const [i, slot] = useState(s.slot);
  const current = b.sockets[i];
  const slots = content.slots;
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
            {b.sockets[j] ? content.modules[b.sockets[j]!.kind][0] : t("free")}
          </button>
        ))}
      </div>
      {current ? (
        <>
          <p>{content.modules[current.kind][1]}</p>
          <p>
            {t("level", { level: current.level })} · {t("heat", { heat: Math.floor(current.heat) })}{" "}
            {current.lock > 0 ? " · " + t("inactiveFor", { seconds: Math.ceil(current.lock) }) : ""}
          </p>
          <button
            className="row"
            disabled={b.alloy < modules[current.kind][1]}
            onClick={() => build(current.kind)}
          >
            <Painting name={current.kind} /> {t("upgrade")}{" "}
            <em>
              <Painting name="alloy" />
              {modules[current.kind][1]}
            </em>
          </button>
          <button className="row" onClick={() => build(null)}>
            {t("dismantle")}
            <em>
              <Painting name="alloy" />+{Math.floor((modules[current.kind][1] * current.level) / 2)}
            </em>
          </button>
        </>
      ) : (
        <>
          <p>{t("buildHelp")}</p>
          {(Object.keys(modules) as Mod[]).map((k) => {
            const cost = modules[k][1];
            const energy = modules[k][5];
            const [name, description] = content.modules[k];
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
                    {description} {energy > 0 ? energy + " " + t("energyUnit") : ""}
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
  const { t, content, locale, setLocale, formatNumber } = useI18n();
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
  const panelTitles = {
    Forja: t("forge"),
    Módulos: t("modules"),
    Energia: t("energy"),
    Mira: t("aim"),
    Opções: t("options"),
    Pausa: t("siegePaused"),
    Guia: t("howToPlay"),
  };
  const title = over
    ? t("towerDestroyed")
    : level
      ? t("chooseUpgrade")
      : panel
        ? panelTitles[panel]
        : "";
  const shop = panel === "Forja" || panel === "Módulos";
  const killsLabel = t(b.kills === 1 ? "kill" : "kills");
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => e.preventDefault()}
      onClick={(e) => {
        if (e.target === ref.current && !over && !level) close();
      }}
    >
      <section>
        <div className="sub">
          {level ? t("level", { level: b.level }) : over ? t("endOfSiege") : "Eternal Tower"}
          <i />
        </div>
        <h2>{title}</h2>
        {!level && !over && (
          <button aria-label={t("close")} className="close" onClick={close}>
            {t("close")}
          </button>
        )}
        {shop && <Resources b={b} />}
        <div className="scroll">
          {over && (
            <>
              <p>{t("overStats", { wave: pad(b.wave), kills: b.kills, killsLabel, best: pad(s.best) })}</p>
              <button className="primary" onClick={() => s.action()}>
                {t("playAgain")}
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
                  <small>{[t("common"), t("advanced"), t("special")][perks[k][2] - 1]}</small>
                  <b>{content.perks[k][0]}</b>
                  <small>{content.perks[k][1]}</small>
                </span>
              </button>
            ))}
          {panel === "Pausa" && (
            <>
              <p>{t("pauseStats", {
                wave: b.wave,
                kills: b.kills,
                killsLabel,
                minutes: Math.floor(b.time / 60),
                seconds: pad(Math.floor(b.time) % 60),
              })}</p>
              <button className="row" onClick={() => s.open("Guia")}>
                {t("howToPlay")}
              </button>
              <button className="primary" onClick={close}>
                {t("continue")}
              </button>
            </>
          )}
          {panel === "Guia" && (
            <>
              <p>{t("guidePulse")}</p>
              <p>{t("guideRewards")}</p>
              <p>{t("guideFusion")}</p>
              <p>{t("guideCamera")}</p>
              <p>{t("guideSession")}</p>
              <button className="primary" onClick={close}>
                {t("gotIt")}
              </button>
            </>
          )}
          {panel === "Forja" && (
            <>
              <p>{t("forgeStats", {
                damage: formatNumber(Math.round(b.damage * b.damageScale)),
                rate: formatNumber(b.rate),
                xp: b.xp,
                cost: levelCost(b.level),
              })}</p>
              {(
                [
                  ["damage", t("power"), t("powerDesc"), "damage"],
                  ["rate", t("rate"), t("rateDesc"), "rate"],
                  ["repair", t("repair"), t("repairDesc"), "restore"],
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
                  {t("activeUpgrades")} ·{" "}
                  {Object.keys(b.buffs)
                    .map((k) => content.perks[k as keyof typeof content.perks][0])
                    .join(", ")}
                </p>
              )}
            </>
          )}
          {panel === "Módulos" && <Workshop s={s} />}
          {panel === "Energia" && (
            <>
              <p>{t("energyHelp")}</p>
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
                    <b>{content.modes[k]}</b>
                    <small>{content.modeDescriptions[i] ?? ""}</small>
                  </span>
                  {b.mode === k && <em>{t("active")}</em>}
                </button>
              ))}
              <p>{t("coreStats", { heat: Math.floor(b.core.heat), shield: Math.floor(b.shield) })}</p>
              {b.sockets.map(
                (m, i) =>
                  m && (
                    <p key={i}>
                      {content.slots[i] ?? ""} · {content.modules[m.kind][0]} · {t("moduleHeat", { heat: Math.floor(m.heat) })}{" "}
                      {m.lock > 0 ? "· " + t("inactive") : ""}
                    </p>
                  ),
              )}
              {b.synergies.map((name) => (
                <p key={name}>{content.synergies[name] ?? name}</p>
              ))}
            </>
          )}
          {panel === "Mira" && (
            <>
              <p>{t("aimHelp")}</p>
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
                    <b>{content.priorities[k]}</b>
                    <small>{content.priorityDescriptions[i] ?? ""}</small>
                  </span>
                  {b.priority === k && <em>{t("active")}</em>}
                </button>
              ))}
            </>
          )}
          {panel === "Opções" && (
            <>
              <label className="language-picker">
                <span>
                  <b>{t("language")}</b>
                  <small>{t("languageHelp")}</small>
                </span>
                <select
                  aria-label={t("language")}
                  data-testid="language-select"
                  value={locale}
                  onChange={(event) => {
                    const next = locales.find((item) => item === event.target.value);
                    if (next) setLocale(next);
                  }}
                >
                  {locales.map((item) => (
                    <option key={item} value={item}>{languageNames[item]}</option>
                  ))}
                </select>
              </label>
              <button className="row" onClick={() => s.open("Guia")}>
                {t("howToPlay")}
              </button>
              <button
                className="row"
                onClick={() => {
                  s.sound = !s.sound;
                  change();
                }}
              >
                {t("soundState", { state: t(s.sound ? "enabled" : "disabled") })}
              </button>
              <p>
                {s.flat ? t("compatible2d") : t("graphicQuality")} · {s.fps || "–"} FPS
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
                      {content.qualities[q]}
                    </button>
                  ))}
                </div>
              )}
              <button className="primary" onClick={close}>
                {t("backToField")}
              </button>
            </>
          )}
        </div>
      </section>
    </dialog>
  );
}

export function Siege() {
  const { t, content, dir } = useI18n();
  const [s] = useState(() => new Session());
  const [, update] = useReducer((n: number) => n + 1, 0);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => attach(s, canvas.current!, update), [s]);
  const b = s.game;
  const blocked = [b.core, ...b.sockets].filter((m) => m && m.lock > 0).length;
  const boss = b.enemies.active.find((e) => ["titan", "boss", "elite"].includes(e.kind));
  return (
    <main className="siege" dir={dir}>
      <canvas ref={canvas} aria-label={t("battlefieldAria")} />
      <div className={"vignette " + (b.hurt > 0 ? "hurt" : "")} />
      <header>
        <div className="vitals">
          <div className="badge">
            <Painting name="citadel" />
            <span>{t("levelShort")} {b.level}</span>
          </div>
          <div className="bars">
            <h1>{content.stages[b.stage] ?? content.stages[0]}</h1>
            <Meter kind="health" value={b.health} />
            <Meter kind="energy" value={b.energy} />
            <div className="xp">
              <i style={{ width: (100 * b.xp) / levelCost(b.level) + "%" }} />
            </div>
          </div>
        </div>
        <div className="wave">
          <strong>
            {t("wave")} <b>{pad(b.wave)}</b>
          </strong>
          <div className="pips">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} className={i <= (b.wave - 1) % 10 ? "filled" : ""} />
            ))}
          </div>
        </div>
        <div className="right">
          <Resources b={b} />
          <button className="square" aria-label={t("options")} onClick={() => s.open("Opções")}>
            {t("options")}
          </button>
          <button
            className="square"
            aria-label={s.started ? t("pause") : t("howToPlay")}
            onClick={() => s.pause()}
          >
            {s.started ? t("pause") : t("guide")}
          </button>
        </div>
      </header>
      {(blocked > 0 || b.energy < 7) && (
        <button className="warning" onClick={() => s.open("Energia")}>
          {b.energy < 7
            ? t("lowEnergy")
            : blocked === 1
              ? t("inactiveOne")
              : t("inactiveMany", { count: blocked })}
        </button>
      )}
      {boss && (
        <div className="boss">
          {boss.kind === "titan"
            ? t("titan")
            : boss.kind === "boss"
              ? t("boss")
              : t("elite")}{" "}
          · {Math.ceil((boss.hp / boss.max) * 100)}%
          <i style={{ width: (100 * boss.hp) / boss.max + "%" }} />
        </div>
      )}
      {b.breakClock > 0 && <div className="next">{t("waveReward")}</div>}
      <aside>
        <button aria-label={t("zoomIn")} onClick={() => s.zoom(1.13)}>
          {t("more")}
        </button>
        <button
          aria-label={t("center")}
          onClick={() => {
            s.view = { x: 0, z: 0, zoom: 1 };
          }}
        >
          {t("center")}
        </button>
        <button aria-label={t("zoomOut")} onClick={() => s.zoom(0.885)}>
          {t("less")}
        </button>
      </aside>
      <footer>
        <div className="zone">
          <div>
            <Painting name="valley" />
            {t("zoneName")}
          </div>
          <span>
            {b.kills} {t(b.kills === 1 ? "kill" : "kills")} · {t("record", { best: pad(s.best) })}
          </span>
        </div>
        <Dock s={s} />
        <div className="pace">
          <button
            className="square"
            aria-label={t("toggleSound")}
            onClick={() => {
              s.sound = !s.sound;
              s.tone(380, 600);
              update();
            }}
          >
            {s.sound ? t("soundOn") : t("soundOff")}
          </button>
          <button
            className="square"
            aria-label={t("changeSpeed")}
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
