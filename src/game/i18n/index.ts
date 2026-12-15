import type { Locale, Translation } from "./types";
import { ptBR } from "./pt-BR";
import { en } from "./en";
import { es } from "./es";
import { ru } from "./ru";
import { fa } from "./fa";
import { ar } from "./ar";
import { fr } from "./fr";
import { de } from "./de";
import { it } from "./it";
import { tr } from "./tr";
import { hi } from "./hi";
import { zhCN } from "./zh-CN";
import { ja } from "./ja";
import { ko } from "./ko";
import { id } from "./id";
import { uk } from "./uk";

export const translations: Record<Locale, Translation> = {
  "pt-BR": ptBR,
  en,
  es,
  ru,
  fa,
  ar,
  fr,
  de,
  it,
  tr,
  hi,
  "zh-CN": zhCN,
  ja,
  ko,
  id,
  uk,
};

export { languageNames, locales, isLocale, isRtlLocale } from "./types";
export type { GameContent, Locale, Translation, UiKey } from "./types";
