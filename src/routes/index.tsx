import { createFileRoute } from "@tanstack/react-router";
import { Siege } from "../game/Siege";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Eternal Tower — Infinite Siege" },
      {
        name: "description",
        content:
          "Defenda o Vale das Ruínas. Construa uma torre modular e sobreviva a um cerco infinito em 3D.",
      },
    ],
  }),
  component: Siege,
});
