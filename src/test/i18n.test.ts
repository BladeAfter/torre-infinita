import { describe, expect, it } from "vitest";
import { modules, perks, stages } from "../lib/tower-game";
import { detectLocale } from "../game/i18n";
import {
  isRtlLocale,
  locales,
  translations,
  type Locale,
} from "../game/i18n/index";
import { uiKeys } from "../game/i18n/types";

const synergyNames = [
  "Tempestade criogênica",
  "Núcleo de plasma",
  "Feixe prismático",
  "Enxame elétrico",
  "Bombardeio infernal",
];

describe("Internationalization", () => {
  it("offers exactly the 16 confirmed languages", () => {
    expect(locales).toHaveLength(16);
    expect(Object.keys(translations).sort()).toEqual([...locales].sort());
  });

  it.each(locales)("%s translates every interface message and game entry", (locale: Locale) => {
    const translation = translations[locale];
    expect(Object.keys(translation.ui).sort()).toEqual([...uiKeys].sort());
    expect(Object.keys(translation.content.modules).sort()).toEqual(Object.keys(modules).sort());
    expect(Object.keys(translation.content.perks).sort()).toEqual(Object.keys(perks).sort());
    expect(translation.content.stages).toHaveLength(stages.length);
    expect(Object.keys(translation.content.synergies).sort()).toEqual([...synergyNames].sort());
    expect(translation.content.slots).toHaveLength(4);
    expect(translation.content.modeDescriptions).toHaveLength(3);
    expect(translation.content.priorityDescriptions).toHaveLength(3);
    expect(Object.keys(translation.content.qualities)).toHaveLength(5);

    const messages = [
      ...Object.values(translation.ui),
      ...translation.content.stages,
      ...translation.content.slots,
      ...Object.values(translation.content.modules).flat(),
      ...Object.values(translation.content.perks).flat(),
      ...Object.values(translation.content.synergies),
    ];
    for (const message of messages) expect(message.trim().length).toBeGreaterThan(0);

    for (const key of uiKeys) {
      const placeholders = (text: string) =>
        [...text.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]).sort();
      expect(placeholders(translation.ui[key])).toEqual(placeholders(translations["pt-BR"].ui[key]));
    }
  });

  it("uses right-to-left layout only for Persian and Arabic", () => {
    expect(locales.filter(isRtlLocale).sort()).toEqual(["ar", "fa"]);
  });

  it("maps browser preferences to the supported locale", () => {
    expect(detectLocale(["pt-PT"])).toBe("pt-BR");
    expect(detectLocale(["zh-TW"])).toBe("zh-CN");
    expect(detectLocale(["fa-IR"])).toBe("fa");
    expect(detectLocale(["xx-XX"])).toBeNull();
  });
});
