import { fileURLToPath } from "node:url";

import { defineConfig } from "oxlint";
import type { OxlintConfig } from "oxlint";

const tanstack: OxlintConfig = defineConfig({
  jsPlugins: [
    {
      name: "react-doctor",
      specifier: fileURLToPath(
        import.meta.resolve("oxlint-plugin-react-doctor")
      ),
    },
  ],
  overrides: [
    {
      files: ["**/routeTree.gen.ts"],
      rules: {
        "unicorn/no-abusive-eslint-disable": "off",
      },
    },
  ],
  rules: {
    "react-doctor/query-destructure-result": "error",
    "react-doctor/query-floating-mutate-async": "error",
    "react-doctor/query-mutation-missing-invalidation": "error",
    "react-doctor/query-no-mutation-in-effect-as-read": "error",
    "react-doctor/query-no-query-in-effect": "error",
    "react-doctor/query-no-rest-destructuring": "error",
    "react-doctor/query-no-usequery-for-mutation": "error",
    "react-doctor/query-no-void-query-fn": "error",
    "react-doctor/query-stable-query-client": "error",
    "react-doctor/tanstack-form-on-submit-requires-prevent-default": "error",
    "react-doctor/tanstack-start-get-mutation": "error",
    "react-doctor/tanstack-start-missing-head-content": "error",
    "react-doctor/tanstack-start-missing-scripts": "error",
    "react-doctor/tanstack-start-no-anchor-element": "error",
    "react-doctor/tanstack-start-no-dynamic-server-fn-import": "error",
    "react-doctor/tanstack-start-no-navigate-in-render": "error",
    "react-doctor/tanstack-start-no-secrets-in-loader": "error",
    "react-doctor/tanstack-start-no-use-server-in-handler": "error",
    "react-doctor/tanstack-start-redirect-in-try-catch": "error",
    "react-doctor/tanstack-start-route-property-order": "error",
    "react-doctor/tanstack-start-server-fn-method-order": "error",
    "react-doctor/tanstack-start-server-fn-validate-input": "error",
    "react-doctor/tanstack-table-no-unstable-data-or-columns": "error",
    "react-doctor/tanstack-virtual-measure-element-requires-data-index":
      "error",
  },
});

export default tanstack;
