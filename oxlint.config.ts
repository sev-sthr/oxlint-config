import { defineConfig } from "oxlint";

import lint from "./src/lint.ts";

export default defineConfig({
  env: {
    node: true,
  },
  extends: [lint],
  ignorePatterns: [...lint.ignorePatterns, "dist/**"],
  options: {
    denyWarnings: true,
    typeCheck: true,
  },
});
