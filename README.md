# @sev-sthr/oxlint-config

Opinionated Oxlint config.

## Install

Use Node.js >=22.18 so it can load `oxlint.config.ts` without extra flags.

```sh
pnpm add -D github:sev-sthr/oxlint-config oxlint oxlint-tsgolint oxfmt
```

This package compiles `dist/` during install. pnpm 12 blocks build scripts for git dependencies by default, so create `pnpm-workspace.yaml` with `allowBuilds` before installing (or append the `allowBuilds` entry if you already have one):

```sh
printf 'allowBuilds:\n  "@sev-sthr/oxlint-config@git+https://github.com/sev-sthr/oxlint-config.git": true\n' > pnpm-workspace.yaml && pnpm add -D github:sev-sthr/oxlint-config oxlint oxlint-tsgolint oxfmt
```

## Setup

Create `oxlint.config.ts` in your project root:

```ts
import { lint, nextjs, react } from "@sev-sthr/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  env: lint.env,
  extends: [lint, react, nextjs],
  ignorePatterns: [...lint.ignorePatterns, ".next/**"],
});
```

Oxlint only reads `env` and `ignorePatterns` from the root config and ignores them inside `extends`. Passing `lint.env` and `lint.ignorePatterns` keeps the preset's globals and default ignores.

For a plain Node or TypeScript repo, import `@sev-sthr/oxlint-config/lint` on its own:

```ts
import lint from "@sev-sthr/oxlint-config/lint";
import { defineConfig } from "oxlint";

export default defineConfig({
  env: lint.env,
  extends: [lint],
  ignorePatterns: lint.ignorePatterns,
});
```

To also check TypeScript compiler errors during lint, set `options: { typeCheck: true }`.

### Formatter

Create `oxfmt.config.ts` in your project root:

```ts
import fmt from "@sev-sthr/oxlint-config/fmt";
import { defineConfig } from "oxfmt";

export default defineConfig({
  ...fmt,
});
```
