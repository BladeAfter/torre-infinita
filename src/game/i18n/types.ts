import type { Mod, Mode, Perk, Priority } from "../../lib/tower-game";
import type { Quality } from "../arena";

export const locales = [
  "pt-BR",
  "en",
  "es",
  "ru",
  "fa",
  "ar",
  "fr",
  "de",
  "it",
  "tr",
  "hi",
  "zh-CN",
  "ja",
  "ko",
  "id",
  "uk",
] as const;

export type Locale = (typeof locales)[number];

export const languageNames: Record<Locale, string> = {
  "pt-BR": "Português",
  en: "English",
  es: "Español",
  ru: "Русский",
  fa: "فارسی",
  ar: "العربية",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  tr: "Türkçe",
  hi: "हिन्दी",
  "zh-CN": "简体中文",
  ja: "日本語",
  ko: "한국어",
  id: "Bahasa Indonesia",
  uk: "Українська",
};

export const isRtlLocale = (locale: Locale) => locale === "fa" || locale === "ar";
export const isLocale = (value: string | null): value is Locale =>
  value !== null && (locales as readonly string[]).includes(value);

export const uiKeys = [
  "metaTitle",
  "metaDescription",
  "health",
  "energy",
  "gold",
  "ton",
  "goldCredits",
  "alloyCredits",
  "forge",
  "modules",
  "loading",
  "startSiege",
  "pulseCooldown",
  "arcanePulse",
  "aim",
  "free",
  "level",
  "heat",
  "inactiveFor",
  "upgrade",
  "dismantle",
  "buildHelp",
  "energyUnit",
  "towerDestroyed",
  "chooseUpgrade",
  "siegePaused",
  "howToPlay",
  "endOfSiege",
  "close",
  "overStats",
  "playAgain",
  "common",
  "advanced",
  "special",
  "pauseStats",
  "continue",
  "guidePulse",
  "guideRewards",
  "guideFusion",
  "guideCamera",
  "guideSession",
  "gotIt",
  "forgeStats",
  "power",
  "powerDesc",
  "rate",
  "rateDesc",
  "repair",
  "repairDesc",
  "activeUpgrades",
  "energyHelp",
  "active",
  "coreStats",
  "moduleHeat",
  "inactive",
  "aimHelp",
  "soundState",
  "enabled",
  "disabled",
  "compatible2d",
  "graphicQuality",
  "backToField",
  "language",
  "languageHelp",
  "levelShort",
  "wave",
  "options",
  "pause",
  "guide",
  "battlefieldAria",
  "lowEnergy",
  "inactiveOne",
  "inactiveMany",
  "titan",
  "boss",
  "elite",
  "waveReward",
  "zoomIn",
  "center",
  "zoomOut",
  "more",
  "less",
  "zoneName",
  "kill",
  "kills",
  "record",
  "toggleSound",
  "soundOn",
  "soundOff",
  "changeSpeed",
] as const;

export type UiKey = (typeof uiKeys)[number];
export type LocalizedItem = readonly [name: string, description: string];

export type GameContent = {
  modules: Record<Mod, LocalizedItem>;
  perks: Record<Perk, LocalizedItem>;
  stages: readonly [string, string, string, string, string, string, string, string];
  slots: readonly [string, string, string, string];
  modes: Record<Mode, string>;
  modeDescriptions: readonly [string, string, string];
  priorities: Record<Priority, string>;
  priorityDescriptions: readonly [string, string, string];
  qualities: Record<Quality, string>;
  synergies: Record<string, string>;
};

export type Translation = {
  ui: Record<UiKey, string>;
  content: GameContent;
};
