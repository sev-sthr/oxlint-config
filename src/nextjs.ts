import { fileURLToPath } from "node:url";

import { defineConfig } from "oxlint";
import type { OxlintConfig } from "oxlint";

const nextjs: OxlintConfig = defineConfig({
  jsPlugins: [
    {
      name: "react-doctor",
      specifier: fileURLToPath(
        import.meta.resolve("oxlint-plugin-react-doctor")
      ),
    },
  ],
  plugins: ["nextjs"],
  rules: {
    "react-doctor/nextjs-async-dynamic-api-not-awaited": "error",
    "react-doctor/nextjs-error-boundary-missing-use-client": "error",
    "react-doctor/nextjs-global-error-missing-html-body": "error",
    "react-doctor/nextjs-image-missing-sizes": "error",
    "react-doctor/nextjs-metadata-url-consistency": "error",
    "react-doctor/nextjs-missing-metadata": "error",
    "react-doctor/nextjs-no-client-side-redirect": "error",
    "react-doctor/nextjs-no-default-export-in-route-handler": "error",
    "react-doctor/nextjs-no-edge-og-runtime": "error",
    "react-doctor/nextjs-no-head-import": "error",
    "react-doctor/nextjs-no-redirect-in-try-catch": "error",
    "react-doctor/nextjs-no-side-effect-in-get-handler": "error",
    "react-doctor/nextjs-no-use-search-params-without-suspense": "error",
    "react-doctor/nextjs-no-vercel-og-import": "error",
  },
});

export default nextjs;
