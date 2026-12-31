import { fileURLToPath } from "node:url";
export default {
  content: [
    fileURLToPath(new URL("./app/", import.meta.url)) + "**/*.{ts,tsx}",
  ],
};
