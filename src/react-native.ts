import { fileURLToPath } from "node:url";

import { defineConfig } from "oxlint";
import type { OxlintConfig } from "oxlint";

const reactNative: OxlintConfig = defineConfig({
  jsPlugins: [
    {
      name: "react-doctor",
      specifier: fileURLToPath(
        import.meta.resolve("oxlint-plugin-react-doctor")
      ),
    },
  ],
  rules: {
    "better-tailwindcss/enforce-canonical-classes": "off",
    "better-tailwindcss/enforce-consistent-class-order": "off",
    "better-tailwindcss/enforce-consistent-variant-order": "off",
    "better-tailwindcss/no-concatenated-classes": "off",
    "better-tailwindcss/no-conflicting-classes": "off",
    "better-tailwindcss/no-deprecated-classes": "off",
    "better-tailwindcss/no-duplicate-classes": "off",
    "better-tailwindcss/no-unnecessary-whitespace": "off",
    "react-doctor/expo-no-non-inlined-env": "error",
    "react-doctor/jsx-numeric-and-leaked-render": "off",
    "react-doctor/rn-animation-reaction-as-derived": "error",
    "react-doctor/rn-bottom-sheet-no-ignored-scroll-prop": "error",
    "react-doctor/rn-bottom-sheet-no-state-in-on-animate": "error",
    "react-doctor/rn-bottom-sheet-use-integrated-scrollable": "error",
    "react-doctor/rn-detox-missing-await": "error",
    "react-doctor/rn-list-callback-per-row": "error",
    "react-doctor/rn-list-data-mapped": "error",
    "react-doctor/rn-list-missing-estimated-item-size": "error",
    "react-doctor/rn-list-recyclable-without-types": "error",
    "react-doctor/rn-no-deep-imports": "error",
    "react-doctor/rn-no-deprecated-modules": "error",
    "react-doctor/rn-no-dimensions-get": "error",
    "react-doctor/rn-no-falsy-and-render": "error",
    "react-doctor/rn-no-image-children": "error",
    "react-doctor/rn-no-inline-flatlist-renderitem": "error",
    "react-doctor/rn-no-inline-object-in-list-item": "error",
    "react-doctor/rn-no-legacy-expo-packages": "error",
    "react-doctor/rn-no-raw-text": "error",
    "react-doctor/rn-no-renderitem-key": "error",
    "react-doctor/rn-no-scroll-state": "error",
    "react-doctor/rn-no-scrollview-mapped-list": "error",
    "react-doctor/rn-platform-shaking-use-direct-import": "error",
    "react-doctor/rn-prefer-pressable-over-gesture-detector": "error",
    "react-doctor/rn-pressable-shared-value-mutation": "error",
    "react-doctor/rn-reanimated-4-no-legacy-spring-thresholds": "error",
    "react-doctor/rn-reanimated-4-no-removed-api": "error",
    "react-doctor/rn-reanimated-4-use-worklets-scheduler": "error",
    "react-doctor/rn-scrollview-dynamic-padding": "error",
    "react-doctor/rn-scrollview-flex-in-content-container": "error",
    "react-doctor/rn-style-prefer-boxshadow": "error",
    "shadcn/no-arbitrary-values": "off",
    "shadcn/no-inline-styles": "off",
    "shadcn/no-raw-colors": "off",
    "shadcn/no-restyle": "off",
    "shadcn/no-unknown-classes": "off",
    "shadcn/require-static-classes": "off",
  },
});

export default reactNative;
