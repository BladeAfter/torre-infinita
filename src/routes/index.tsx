import { createFileRoute } from "@tanstack/react-router";
import { Siege } from "../game/Siege";
import { I18nProvider } from "../game/i18n";

const description =
  "Defenda o Vale das Ruínas. Construa uma torre modular e sobreviva a um cerco infinito em 3D.";

function LocalizedSiege() {
  return (
    <I18nProvider>
      <Siege />
    </I18nProvider>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Eternal Tower — Cerco Infinito" },
      { name: "description", content: description },
      { property: "og:title", content: "Eternal Tower — Cerco Infinito" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LocalizedSiege,
});
