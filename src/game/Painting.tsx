// Vite fingerprints each picture for caching and embeds it in the portable build.
const paintings = import.meta.glob<string>("./paintings/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});

type PaintingName =
  | "alloy"
  | "bolt"
  | "cannon"
  | "citadel"
  | "damage"
  | "drone"
  | "efficiency"
  | "electricity"
  | "fire"
  | "forge"
  | "frost"
  | "gate"
  | "gold"
  | "gravity"
  | "ice"
  | "laser"
  | "mend"
  | "orbit"
  | "power"
  | "pulse"
  | "rate"
  | "reactor"
  | "repair"
  | "reserve"
  | "restore"
  | "ricochet"
  | "shell"
  | "shock"
  | "siege"
  | "sight"
  | "tesla"
  | "valley"
  | "volley"
  | "ward";

export function Painting({ name }: { name: PaintingName }) {
  return (
    <img
      className="painting"
      alt=""
      draggable={false}
      src={paintings[`./paintings/${name}.webp`]}
    />
  );
}
