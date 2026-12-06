import { defineConfig } from "oxfmt";

export default defineConfig({
  printWidth: 80,
  proseWrap: "never",
  sortImports: {
    ignoreCase: true,
    newlinesBetween: true,
    order: "asc",
  },
  trailingComma: "es5",
});
