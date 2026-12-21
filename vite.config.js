import { readFileSync } from "node:fs";
import tailwind from "@tailwindcss/vite";
export default {
  plugins: [
    tailwind(),
    {
      name: "paint-intro",
      transformIndexHtml() {
        return [
          {
            tag: "script",
            injectTo: "body-prepend",
            children: readFileSync(
              new URL("./splash.js", import.meta.url),
              "utf8",
            ),
          },
        ];
      },
    },
  ],
  esbuild: { jsx: "automatic" },
};
