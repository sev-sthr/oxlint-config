import type { OxfmtConfig } from "oxfmt";

const fmt = {
  printWidth: 80,
  proseWrap: "never",
  sortImports: {
    ignoreCase: true,
    newlinesBetween: true,
    order: "asc",
  },
  trailingComma: "es5",
} satisfies OxfmtConfig;

export default fmt;
