import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { unwrapExpression } from "./lib/expression.ts";

function isEmptyObjectExpression(node: ESTree.Expression): boolean {
  const unwrapped = unwrapExpression(node);
  return (
    unwrapped.type === "ObjectExpression" && unwrapped.properties.length === 0
  );
}

function isConditionalEmptyObjectSpread(node: ESTree.Expression): boolean {
  const conditional = unwrapExpression(node);
  return (
    conditional.type === "ConditionalExpression" &&
    (isEmptyObjectExpression(conditional.consequent) ||
      isEmptyObjectExpression(conditional.alternate))
  );
}

/** Ban conditional empty-object spreads without changing their omission semantics. */
export const noConditionalEmptyObjectSpreadRule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow object spreads that conditionally spread an empty object to omit fields.",
    },
    messages: {
      avoid:
        "Replace the empty object with `null` in this conditional spread. Spreading `null` adds no properties.",
    },
  },
  createOnce(context) {
    return {
      SpreadElement(node) {
        if (node.parent.type !== "ObjectExpression") {
          return;
        }

        if (isConditionalEmptyObjectSpread(node.argument)) {
          context.report({ node, messageId: "avoid" });
        }
      },
    };
  },
});
