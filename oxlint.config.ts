import { defineConfig } from "oxlint";

import lint from "./src/lint.ts";

export default defineConfig({
  categories: {
    correctness: "error",
    perf: "error",
  },
  env: {
    node: true,
  },
  extends: [lint],
  ignorePatterns: ["node_modules/**"],
  options: {
    denyWarnings: true,
    reportUnusedDisableDirectives: "error",
    typeAware: true,
    typeCheck: true,
  },
});
