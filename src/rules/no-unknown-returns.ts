import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  createTypeAliasEnvironment,
  resolvedTypeMatches,
} from "./lib/type-alias-resolution.ts";
import type { TypeAliasEnvironment } from "./lib/type-alias-resolution.ts";

type FunctionWithReturnType =
  | ESTree.ArrowFunctionExpression
  | ESTree.Function
  | ESTree.TSCallSignatureDeclaration
  | ESTree.TSConstructSignatureDeclaration
  | ESTree.TSConstructorType
  | ESTree.TSFunctionType
  | ESTree.TSMethodSignature;

const isInsideTypeParameterBound = (node: ESTree.Node): boolean => {
  let child: ESTree.Node = node;
  let parent: ESTree.Node | null = child.parent;
  while (parent !== null && parent.type !== "Program") {
    if (
      parent.type === "TSTypeParameter" &&
      (parent.constraint === child || parent.default === child)
    ) {
      return true;
    }
    child = parent;
    parent = child.parent;
  }
  return false;
};

const unwrapExport = (node: ESTree.Node): ESTree.Node | null => {
  if (
    node.type === "ExportNamedDeclaration" ||
    node.type === "ExportDefaultDeclaration"
  ) {
    return node.declaration;
  }
  return node;
};

const statementBody = (node: ESTree.Node): Array<ESTree.Node> | null => {
  if (
    node.type === "Program" ||
    node.type === "BlockStatement" ||
    node.type === "TSModuleBlock"
  ) {
    return node.body;
  }
  return null;
};

const previousSibling = (
  siblings: ReadonlyArray<ESTree.Node> | null,
  node: ESTree.Node
): ESTree.Node | null => {
  const index = siblings?.indexOf(node) ?? -1;
  return index > 0 && siblings !== null ? siblings[index - 1] : null;
};

const hasPreviousFunctionOverload = (node: ESTree.Function): boolean => {
  if (node.type !== "FunctionDeclaration" || node.id === null) {
    return false;
  }
  const declaration =
    node.parent.type === "ExportNamedDeclaration" ? node.parent : node;
  const previous = previousSibling(
    statementBody(declaration.parent),
    declaration
  );
  const overload = previous === null ? null : unwrapExport(previous);
  return (
    overload?.type === "TSDeclareFunction" && overload.id?.name === node.id.name
  );
};

/** Ban function contracts that return unknown instead of a parsed domain type. */
export const noUnknownReturnsRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow functions whose explicit return contract is unknown or Promise<unknown>.",
    },
    messages: {
      unknownReturn:
        "This function exposes `unknown` to its caller. Parse the value at its boundary and return a named domain type.",
    },
  },
  createOnce(context) {
    let environment: TypeAliasEnvironment | null = null;

    const resolvesToUnknown = (type: ESTree.TSType): boolean =>
      environment !== null &&
      resolvedTypeMatches(type, environment, (resolved, matches) => {
        if (resolved.type === "TSUnknownKeyword") {
          return true;
        }
        if (resolved.type === "TSParenthesizedType") {
          return matches(resolved.typeAnnotation);
        }
        if (resolved.type === "TSUnionType") {
          return resolved.types.some(matches);
        }
        if (
          resolved.type !== "TSTypeReference" ||
          resolved.typeName.type !== "Identifier" ||
          (resolved.typeName.name !== "Promise" &&
            resolved.typeName.name !== "PromiseLike")
        ) {
          return false;
        }
        const value = resolved.typeArguments?.params[0];
        return value !== undefined && matches(value);
      });

    const hasPreviousMethodOverload = (node: ESTree.Function): boolean => {
      const method = node.parent;
      if (method.type !== "MethodDefinition") {
        return false;
      }
      const classBody = method.parent;
      if (classBody.type !== "ClassBody") {
        return false;
      }
      const previous = previousSibling(classBody.body, method);
      const { sourceCode } = context;
      return (
        previous?.type === "MethodDefinition" &&
        previous.value.type === "TSEmptyBodyFunctionExpression" &&
        previous.kind === method.kind &&
        previous.static === method.static &&
        previous.computed === method.computed &&
        sourceCode.getText(previous.key) === sourceCode.getText(method.key)
      );
    };

    const hasPreviousOverload = (node: ESTree.Function): boolean =>
      hasPreviousFunctionOverload(node) || hasPreviousMethodOverload(node);

    const checkReturnType = (node: FunctionWithReturnType) => {
      if (isInsideTypeParameterBound(node)) {
        return;
      }
      const annotation = node.returnType;
      if (annotation === null || annotation === undefined) {
        return;
      }
      if (!resolvesToUnknown(annotation.typeAnnotation)) {
        return;
      }
      context.report({
        node: annotation.typeAnnotation,
        messageId: "unknownReturn",
      });
    };

    return {
      Program(node) {
        environment = createTypeAliasEnvironment(
          node,
          context.sourceCode.visitorKeys
        );
      },
      ArrowFunctionExpression: checkReturnType,
      FunctionDeclaration(node) {
        if (!hasPreviousOverload(node)) {
          checkReturnType(node);
        }
      },
      FunctionExpression(node) {
        if (!hasPreviousOverload(node)) {
          checkReturnType(node);
        }
      },
      TSCallSignatureDeclaration: checkReturnType,
      TSConstructSignatureDeclaration: checkReturnType,
      TSConstructorType: checkReturnType,
      TSDeclareFunction: checkReturnType,
      TSEmptyBodyFunctionExpression: checkReturnType,
      TSFunctionType: checkReturnType,
      TSMethodSignature: checkReturnType,
    };
  },
});
