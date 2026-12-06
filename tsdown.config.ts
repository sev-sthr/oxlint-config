import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  dts: true,
  entry: {
    fmt: "src/fmt.ts",
    index: "src/index.ts",
    lint: "src/lint.ts",
    nextjs: "src/nextjs.ts",
    react: "src/react.ts",
    "react-native": "src/react-native.ts",
    "rules/index": "src/rules/index.ts",
    tanstack: "src/tanstack.ts",
    vitest: "src/vitest.ts",
  },
  fixedExtension: false,
  format: "esm",
  outDir: "dist",
  platform: "node",
});
