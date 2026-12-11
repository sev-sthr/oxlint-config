import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cwd } from "node:process";
import { fileURLToPath } from "node:url";

import { defineConfig } from "oxlint";
import type { OxlintConfig } from "oxlint";

const tailwindImportPattern = /@import\s+["']tailwindcss(?:\/|["'])/u;

const tailwindEntryPointCandidates = [
  "src/app/globals.css",
  "app/globals.css",
  "src/index.css",
  "src/globals.css",
  "src/styles.css",
  "src/styles/globals.css",
  "src/styles/app.css",
];

function readTailwindCssFromComponentsJson(
  projectRoot: string
): string | undefined {
  const configPath = join(projectRoot, "components.json");
  if (!existsSync(configPath)) {
    return undefined;
  }

  try {
    const parsed: unknown = JSON.parse(readFileSync(configPath, "utf8"));
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("tailwind" in parsed)
    ) {
      return undefined;
    }

    const { tailwind } = parsed;
    if (
      typeof tailwind !== "object" ||
      tailwind === null ||
      !("css" in tailwind) ||
      typeof tailwind.css !== "string"
    ) {
      return undefined;
    }

    return existsSync(join(projectRoot, tailwind.css))
      ? tailwind.css
      : undefined;
  } catch {
    return undefined;
  }
}

function findTailwindEntryPoint(projectRoot: string): string | undefined {
  const fromComponentsJson = readTailwindCssFromComponentsJson(projectRoot);
  if (fromComponentsJson !== undefined) {
    return fromComponentsJson;
  }

  for (const candidate of tailwindEntryPointCandidates) {
    const fullPath = join(projectRoot, candidate);
    if (!existsSync(fullPath)) {
      continue;
    }

    try {
      if (tailwindImportPattern.test(readFileSync(fullPath, "utf8"))) {
        return candidate;
      }
    } catch {
      continue;
    }
  }

  return undefined;
}

const tailwindEntryPoint = findTailwindEntryPoint(cwd());
const tailwindRuleConfig: "error" | ["error", { entryPoint: string }] =
  tailwindEntryPoint === undefined
    ? "error"
    : ["error", { entryPoint: tailwindEntryPoint }];

const testFiles = [
  "**/*.{test,spec,integration,e2e}.{ts,tsx,js,jsx,mts,cts,mjs,cjs}",
  "**/__tests__/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}",
];

const react: OxlintConfig = defineConfig({
  jsPlugins: [
    {
      name: "better-tailwindcss",
      specifier: fileURLToPath(
        import.meta.resolve("eslint-plugin-better-tailwindcss")
      ),
    },
    {
      name: "react-doctor",
      specifier: fileURLToPath(
        import.meta.resolve("oxlint-plugin-react-doctor")
      ),
    },
    {
      name: "shadcn",
      specifier: fileURLToPath(import.meta.resolve("@shadcn/lint")),
    },
  ],
  overrides: [
    {
      files: ["**/components/ui/**"],
      rules: {
        "shadcn/no-arbitrary-values": "off",
        "shadcn/no-restyle": "off",
        "shadcn/require-static-classes": "off",
      },
    },
    {
      files: testFiles,
      rules: {
        "react-doctor/no-usememo-simple-expression": "off",
      },
    },
  ],
  plugins: ["react", "jsx-a11y"],
  rules: {
    "better-tailwindcss/enforce-canonical-classes": tailwindRuleConfig,
    "better-tailwindcss/enforce-consistent-class-order": tailwindRuleConfig,
    "better-tailwindcss/enforce-consistent-variant-order": tailwindRuleConfig,
    "better-tailwindcss/no-concatenated-classes": "error",
    "better-tailwindcss/no-conflicting-classes": tailwindRuleConfig,
    "better-tailwindcss/no-deprecated-classes": tailwindRuleConfig,
    "better-tailwindcss/no-duplicate-classes": "error",
    "better-tailwindcss/no-unnecessary-whitespace": "error",
    "jsx-a11y/anchor-ambiguous-text": "error",
    "jsx-a11y/aria-role": [
      "error",
      {
        ignoreNonDOM: true,
      },
    ],
    "jsx-a11y/label-has-associated-control": [
      "error",
      {
        controlComponents: ["Input", "Select", "Textarea", "Checkbox", "Radio"],
        depth: 3,
        labelComponents: ["Label"],
      },
    ],
    "jsx-a11y/no-autofocus": "off",
    "react-doctor/advanced-event-handler-refs": "error",
    "react-doctor/anchor-target-exists": "error",
    "react-doctor/async-defer-await": "error",
    "react-doctor/async-parallel": "error",
    "react-doctor/auth-token-in-web-storage": "error",
    "react-doctor/base-ui-dialog-popup-requires-title": "error",
    "react-doctor/base-ui-field-requires-label": "error",
    "react-doctor/base-ui-tabs-tab-requires-list": "error",
    "react-doctor/class-component-missing-component-will-unmount-teardown":
      "error",
    "react-doctor/client-passive-event-listeners": "error",
    "react-doctor/debounce-no-cleanup": "error",
    "react-doctor/dialog-has-accessible-name": "error",
    "react-doctor/effect-listener-cleanup-mismatch": "error",
    "react-doctor/effect-listener-cleanup-reference-mismatch": "error",
    "react-doctor/effect-needs-cleanup": "error",
    "react-doctor/effect-observer-needs-disconnect": "error",
    "react-doctor/effect-raf-loop-needs-cancel": "error",
    "react-doctor/effect-remove-listener-inline-handler": "error",
    "react-doctor/hook-import-rename-loses-use-prefix": "error",
    "react-doctor/html-label-has-single-control": "error",
    "react-doctor/html-no-invalid-paragraph-child": "error",
    "react-doctor/html-no-invalid-table-nesting": "error",
    "react-doctor/html-no-nested-form": "error",
    "react-doctor/html-no-nested-interactive": "error",
    "react-doctor/js-async-reduce-without-awaited-acc": "error",
    "react-doctor/js-batch-dom-css": "error",
    "react-doctor/js-cache-storage": "error",
    "react-doctor/js-hoist-intl": "error",
    "react-doctor/js-hoist-regexp": "error",
    "react-doctor/js-index-maps": "error",
    "react-doctor/js-min-max-loop": "error",
    "react-doctor/js-set-map-lookups": "error",
    "react-doctor/jsx-numeric-and-leaked-render": "error",
    "react-doctor/motion-animate-presence-must-outlive-child": "error",
    "react-doctor/motion-animate-presence-requires-key": "error",
    "react-doctor/motion-animate-presence-wait-single-child": "error",
    "react-doctor/motion-create-in-render": "error",
    "react-doctor/motion-drag-axis-constraint-mismatch": "error",
    "react-doctor/motion-imperative-animation-in-render": "error",
    "react-doctor/motion-keyframe-times-mismatch": "error",
    "react-doctor/motion-layout-on-inline-element": "error",
    "react-doctor/motion-unstable-layout-id-in-iteration": "error",
    "react-doctor/motion-use-transform-range-length": "error",
    "react-doctor/motion-value-constructor-in-render": "error",
    "react-doctor/motion-value-subscription-in-render": "error",
    "react-doctor/no-adjust-state-on-prop-change": "error",
    "react-doctor/no-arithmetic-on-optional-chained-operand": "error",
    "react-doctor/no-array-find-result-member-access-without-guard": "error",
    "react-doctor/no-array-index-deref-without-bounds-or-empty-guard": "error",
    "react-doctor/no-assertive-status": "error",
    "react-doctor/no-async-effect-callback": "error",
    "react-doctor/no-async-event-handler-without-reentry-guard": "error",
    "react-doctor/no-autoplay-without-muted": "error",
    "react-doctor/no-blocked-paste": "error",
    "react-doctor/no-boolean-toggle-without-functional-update": "error",
    "react-doctor/no-broken-image-source": "error",
    "react-doctor/no-call-component-as-function": "error",
    "react-doctor/no-chain-state-updates": "error",
    "react-doctor/no-collapsed-literal-or-chain-as-value": "error",
    "react-doctor/no-conflicting-spring-options": "error",
    "react-doctor/no-controlled-input-value-without-state-update": "error",
    "react-doctor/no-create-context-in-render": "error",
    "react-doctor/no-create-object-url-in-render": "error",
    "react-doctor/no-create-object-url-without-revoke": "error",
    "react-doctor/no-create-ref-in-function-component": "error",
    "react-doctor/no-create-store-in-render": "error",
    "react-doctor/no-default-props": "error",
    "react-doctor/no-deprecated-keyboard-event-keycode-which": "error",
    "react-doctor/no-derived-state": "error",
    "react-doctor/no-derived-useState": "error",
    "react-doctor/no-document-start-view-transition": "error",
    "react-doctor/no-document-write": "error",
    "react-doctor/no-dynamic-import-path": "error",
    "react-doctor/no-eager-new-in-use-state-initializer": "error",
    "react-doctor/no-effect-event-in-deps": "error",
    "react-doctor/no-effect-with-fresh-deps": "error",
    "react-doctor/no-effect-wrapper-discards-callback-cleanup-return": "error",
    "react-doctor/no-event-handler": "error",
    "react-doctor/no-event-trigger-state": "error",
    "react-doctor/no-fetch-in-effect": "error",
    "react-doctor/no-fetch-response-used-without-status-check": "error",
    "react-doctor/no-fill-map-element-as-key": "error",
    "react-doctor/no-flush-sync": "error",
    "react-doctor/no-focusable-content-in-aria-hidden": "error",
    "react-doctor/no-full-lodash-import": "error",
    "react-doctor/no-giant-component": "error",
    "react-doctor/no-global-css-variable-animation": "error",
    "react-doctor/no-hydration-branch-on-browser-global": "error",
    "react-doctor/no-img-lazy-with-high-fetchpriority": "error",
    "react-doctor/no-impure-state-updater": "error",
    "react-doctor/no-indeterminate-attribute": "error",
    "react-doctor/no-initialize-state": "error",
    "react-doctor/no-inline-hoc-on-component": "error",
    "react-doctor/no-inline-prop-on-memo-component": "error",
    "react-doctor/no-invalid-progress-range": "error",
    "react-doctor/no-large-animated-blur": "error",
    "react-doctor/no-layout-property-animation": "error",
    "react-doctor/no-legacy-context-api": "error",
    "react-doctor/no-loading-flag-reset-outside-finally": "error",
    "react-doctor/no-locale-format-in-render": "error",
    "react-doctor/no-match-media-in-state-initializer": "error",
    "react-doctor/no-mirror-prop-effect": "error",
    "react-doctor/no-mixed-srcset-descriptors": "error",
    "react-doctor/no-moment": "error",
    "react-doctor/no-multiple-main-landmarks": "error",
    "react-doctor/no-multiple-unlabeled-navigation-landmarks": "error",
    "react-doctor/no-mutable-in-deps": "error",
    "react-doctor/no-mutate-queried-dom-node-in-component": "error",
    "react-doctor/no-mutate-then-set-or-return-same-reference": "error",
    "react-doctor/no-mutating-array-method-on-prop-or-hook-result": "error",
    "react-doctor/no-mutating-reducer-state": "error",
    "react-doctor/no-non-literal-selector-query-without-try-catch": "error",
    "react-doctor/no-nondeterministic-id-value-in-render-body": "error",
    "react-doctor/no-nullish-coalescing-arithmetic-precedence": "error",
    "react-doctor/no-object-keys-values-entries-on-maybe-undefined": "error",
    "react-doctor/no-pass-data-to-parent": "error",
    "react-doctor/no-pass-live-state-to-parent": "error",
    "react-doctor/no-path-prefix-containment": "error",
    "react-doctor/no-permanent-will-change": "error",
    "react-doctor/no-placeholder-only-field": "error",
    "react-doctor/no-predicate-function-reference-in-boolean-position": "error",
    "react-doctor/no-prevent-default": "error",
    "react-doctor/no-promise-then-side-effect-in-effect-without-catch": "error",
    "react-doctor/no-prop-callback-in-effect": "error",
    "react-doctor/no-prop-callback-in-render": "error",
    "react-doctor/no-random-key": "error",
    "react-doctor/no-react-dom-deprecated-apis": "error",
    "react-doctor/no-react19-deprecated-apis": "error",
    "react-doctor/no-render-in-render": "error",
    "react-doctor/no-reset-all-state-on-prop-change": "error",
    "react-doctor/no-responsive-hidden-accessible-name": "error",
    "react-doctor/no-secrets-in-client-code": "error",
    "react-doctor/no-self-updating-effect": "error",
    "react-doctor/no-set-state-after-await-in-effect": "error",
    "react-doctor/no-side-effect-in-state-updater-function": "error",
    "react-doctor/no-spread-props-over-defaults-clobbers-with-undefined":
      "error",
    "react-doctor/no-srcset-without-sizes": "error",
    "react-doctor/no-stale-timer-ref": "error",
    "react-doctor/no-static-motion-config-never": "error",
    "react-doctor/no-string-false-on-boolean-attribute": "error",
    "react-doctor/no-sync-xhr": "error",
    "react-doctor/no-transition-all": "error",
    "react-doctor/no-uncontrolled-input": "error",
    "react-doctor/no-undeferred-third-party": "error",
    "react-doctor/no-unescaped-dynamic-string-in-regexp": "error",
    "react-doctor/no-unguarded-browser-global-at-module-scope": "error",
    "react-doctor/no-unguarded-browser-global-in-render-or-hook-init": "error",
    "react-doctor/no-unguarded-numeric-input-parse": "error",
    "react-doctor/no-unguarded-throwing-parse-call": "error",
    "react-doctor/no-uninformative-aria-label": "error",
    "react-doctor/no-unowned-async-error-clear": "error",
    "react-doctor/no-unsafe-json-parse": "error",
    "react-doctor/no-unthrottled-scroll-mutation": "error",
    "react-doctor/no-usememo-simple-expression": "error",
    "react-doctor/no-whole-object-default-losing-per-key-defaults": "error",
    "react-doctor/no-whole-object-dep-with-member-reads": "error",
    "react-doctor/pointer-capture-needs-cancel-handler": "error",
    "react-doctor/prefer-dynamic-import": "error",
    "react-doctor/prefer-html-dialog": "error",
    "react-doctor/prefer-stable-empty-fallback": "error",
    "react-doctor/prefer-use-effect-event": "error",
    "react-doctor/prefer-use-sync-external-store": "error",
    "react-doctor/radio-input-missing-name": "error",
    "react-doctor/react-markdown-unsanitized-raw-html": "error",
    "react-doctor/rendering-hydration-mismatch-time": "error",
    "react-doctor/rendering-hydration-no-flicker": "error",
    "react-doctor/rendering-script-defer-async": "error",
    "react-doctor/rerender-defer-reads-hook": "error",
    "react-doctor/rerender-dependencies": "error",
    "react-doctor/rerender-derived-state-from-hook": "error",
    "react-doctor/rerender-functional-setstate": "error",
    "react-doctor/rerender-lazy-ref-init": "error",
    "react-doctor/rerender-lazy-state-init": "error",
    "react-doctor/rerender-memo-before-early-return": "error",
    "react-doctor/rerender-state-only-in-handlers": "error",
    "react-doctor/rerender-transitions-scroll": "error",
    "react-doctor/role-button-requires-complete-keyboard-activation": "error",
    "react-doctor/server-after-nonblocking": "error",
    "react-doctor/server-auth-actions": "error",
    "react-doctor/server-cache-with-object-literal": "error",
    "react-doctor/server-fetch-without-revalidate": "error",
    "react-doctor/server-hoist-static-io": "error",
    "react-doctor/server-no-mutable-module-state": "error",
    "react-doctor/server-sequential-independent-await": "error",
    "react-doctor/shadcn-command-item-state-variant-requires-value": "error",
    "react-doctor/shadcn-dialog-content-requires-title": "error",
    "react-doctor/shadcn-form-item-requires-label": "error",
    "react-doctor/shadcn-icon-button-requires-label": "error",
    "react-doctor/shadcn-input-group-no-raw-controls": "error",
    "react-doctor/shadcn-tabs-trigger-requires-list": "error",
    "react-doctor/use-lazy-motion": "error",
    "react-doctor/waapi-animation-in-render": "error",
    "react-doctor/web-animation-offsets-valid": "error",
    "react-doctor/window-open-without-noopener": "error",
    "react-doctor/zustand-no-fresh-selector-result": "error",
    "react-doctor/zustand-no-get-during-initialization": "error",
    "react-doctor/zustand-no-mutating-state": "error",
    "react-doctor/zustand-no-whole-store-destructure": "error",
    "react/button-has-type": "error",
    "react/capitalized-calls": "error",
    "react/checked-requires-onchange-or-readonly": "error",
    "react/display-name": "error",
    "react/exhaustive-effect-dependencies": "error",
    "react/forward-ref-uses-ref": "off",
    "react/hook-use-state": "error",
    "react/hooks": "error",
    "react/iframe-missing-sandbox": "error",
    "react/jsx-curly-brace-presence": "error",
    "react/jsx-fragments": "error",
    "react/jsx-no-comment-textnodes": "error",
    "react/jsx-no-script-url": "error",
    "react/jsx-no-target-blank": [
      "error",
      {
        forms: true,
      },
    ],
    "react/jsx-no-useless-fragment": "error",
    "react/jsx-pascal-case": "error",
    "react/memo-dependencies": "error",
    "react/no-clone-element": "error",
    "react/no-danger": "error",
    "react/no-namespace": "error",
    "react/no-react-children": "error",
    "react/no-redundant-should-component-update": "error",
    "react/no-set-state": "error",
    "react/no-unescaped-entities": "error",
    "react/no-unknown-property": "error",
    "react/no-unstable-nested-components": "error",
    "react/prefer-es6-class": "error",
    "react/prefer-function-component": "error",
    "react/require-render-return": "error",
    "react/rules-of-hooks": "error",
    "react/self-closing-comp": "error",
    "react/state-in-constructor": "error",
    "react/style-prop-object": "error",
    "react/unsupported-syntax": "error",
    "shadcn/no-arbitrary-values": ["error", { allow: ["layout"] }],
    "shadcn/no-inline-styles": "error",
    "shadcn/no-raw-colors": "error",
    "shadcn/no-restyle": ["error", { allow: ["layout"] }],
    "shadcn/no-unknown-classes": "error",
    "shadcn/require-static-classes": "error",
    "typescript/no-misused-promises": [
      "error",
      {
        checksVoidReturn: {
          attributes: false,
        },
      },
    ],
  },
});

export default react;
