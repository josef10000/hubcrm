import { fileURLToPath } from "node:url";
export default {
  content: [
    fileURLToPath(new URL("./apps/web/app/", import.meta.url)) +
      "**/*.{ts,tsx}",
  ],
};
