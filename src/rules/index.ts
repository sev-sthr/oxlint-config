import { definePlugin } from "@oxlint/plugins";

import { noArrayFilterMapRule } from "./no-array-filter-map.ts";
import { noChainedTypeAssertionsRule } from "./no-chained-type-assertions.ts";
import { noConditionalEmptyObjectSpreadRule } from "./no-conditional-empty-object-spread.ts";
import { noKnownValueWideningRule } from "./no-known-value-widening.ts";
import { noObjectParametersRule } from "./no-object-parameters.ts";
import { noReduceAccumulatorCopyRule } from "./no-reduce-accumulator-copy.ts";
import { noUnknownReturnsRule } from "./no-unknown-returns.ts";
import { noUnknownTypeAliasesRule } from "./no-unknown-type-aliases.ts";
import { noUnsafeDictionaryTypeRule } from "./no-unsafe-dictionary-type.ts";
import { noWidenThenAssertRule } from "./no-widen-then-assert.ts";

const qualityPlugin = definePlugin({
  meta: { name: "quality" },
  rules: {
    "no-array-filter-map": noArrayFilterMapRule,
    "no-chained-type-assertions": noChainedTypeAssertionsRule,
    "no-conditional-empty-object-spread": noConditionalEmptyObjectSpreadRule,
    "no-known-value-widening": noKnownValueWideningRule,
    "no-object-parameters": noObjectParametersRule,
    "no-reduce-accumulator-copy": noReduceAccumulatorCopyRule,
    "no-unknown-returns": noUnknownReturnsRule,
    "no-unknown-type-aliases": noUnknownTypeAliasesRule,
    "no-unsafe-dictionary-type": noUnsafeDictionaryTypeRule,
    "no-widen-then-assert": noWidenThenAssertRule,
  },
});

export default qualityPlugin;
