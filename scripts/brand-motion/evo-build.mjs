import { writeFileSync } from "node:fs";
import { evo, strokes } from "./evolution.mjs";
const out = new URL("../../public/evolution/", import.meta.url);
writeFileSync(
  new URL("icon.svg", out),
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0d1717"/><g fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">' +
    strokes
      .map(
        (d, i) =>
          '<path stroke="' + (i ? "#bdf9ae" : "#56bfa3") + '" d="' + d + '"/>',
      )
      .join("") +
    "</g></svg>",
);
writeFileSync(
  new URL("motion.css", out),
  strokes
    .map(
      (_, i) =>
        ".intro path:nth-child(" +
        (i + 1) +
        "){animation:evo" +
        i +
        " 1.6s linear both}@keyframes evo" +
        i +
        "{" +
        Array.from({ length: 33 }, (_, n) => {
          const p = evo(n * 3, i);
          return (
            (n / 32) * 100 +
            "%{opacity:" +
            p.opacity.toFixed(3) +
            ";transform:" +
            p.transform +
            "}"
          );
        }).join("") +
        "}",
    )
    .join("\n"),
);
