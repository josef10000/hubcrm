// npm ci (in scripts/brand-motion), then node body-story-build.mjs.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
await build({
  absWorkingDir: fileURLToPath(new URL(".", import.meta.url)),
  entryPoints: ["body-story.jsx"],
  outdir: "../../public/evolution",
  entryNames: "movie",
  chunkNames: "motion/[name]-[hash]",
  splitting: true,
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2020",
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
});
