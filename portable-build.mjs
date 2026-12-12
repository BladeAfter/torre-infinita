import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const key = "portable-entry.tsx";
const result = await build({
  configFile: false,
  publicDir: false,
  plugins: [
    tailwind(),
    {
      name: "portable",
      resolveId(id) {
        if (id === key) return process.cwd() + "/" + key;
      },
      load(id) {
        if (id.endsWith("/" + key))
          return `import {createRoot} from 'react-dom/client'; import {Siege} from './src/game/Siege'; import './src/styles.css';createRoot(document.getElementById('game')).render(<Siege/>)`;
      },
    },
  ],
  build: {
    write: false,
    assetsInlineLimit: 500000,
    cssCodeSplit: false,
    rolldownOptions: { input: key, output: { format: "es", codeSplitting: false } },
  },
});
const output = result.output;
const css = output.find((file) => file.fileName.endsWith(".css")).source;
const icon = "data:image/svg+xml;base64," + readFileSync("public/favicon.svg").toString("base64");
const js = output
  .find((f) => f.type === "chunk")
  .code.replaceAll("/favicon.svg", icon)
  .replace(/<\/script/gi, "<\\/script");
const licenses = [
  "react",
  "react-dom",
  "three",
  "lucide-react",
  "@fontsource/cinzel",
  "@fontsource/barlow-condensed",
]
  .map((name) => name + "\n" + readFileSync("node_modules/" + name + "/LICENSE", "utf8"))
  .join("\n");
mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/Eternal-Tower.html",
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Eternal Tower — Infinite Siege</title><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="icon" href="${icon}"><style>${css}</style></head><body><div id="game"></div><script type="module">${js}</script><!--${licenses}--></body></html>`,
);
