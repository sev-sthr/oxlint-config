import { fileURLToPath } from "node:url";

import { defineConfig } from "oxlint";

export default defineConfig({
  jsPlugins: [
    {
      name: "quality",
      specifier: fileURLToPath(new URL("./rules/index.ts", import.meta.url)),
    },
  ],
  rules: {
    "no-restricted-properties": [
      "error",
      {
        message:
          "Replace `Reflect.apply` with a typed function call. Model dynamic dispatch behind a named interface.",
        object: "Reflect",
        property: "apply",
      },
      {
        message:
          "Replace `Reflect.get` with typed property access. Parse dynamic input into a named domain type before reading it.",
        object: "Reflect",
        property: "get",
      },
    ],
    "quality/no-array-filter-map": "error",
    "quality/no-chained-type-assertions": "error",
    "quality/no-conditional-empty-object-spread": "error",
    "quality/no-known-value-widening": "error",
    "quality/no-object-parameters": "error",
    "quality/no-reduce-accumulator-copy": "error",
    "quality/no-unknown-returns": "error",
    "quality/no-unknown-type-aliases": "error",
    "quality/no-unsafe-dictionary-type": "error",
    "quality/no-widen-then-assert": "error",
  },
});
