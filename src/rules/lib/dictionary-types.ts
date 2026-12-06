import type { ESTree } from "@oxlint/plugins";

import {
  createTypeAliasEnvironment,
  hasVisibleTypeBinding,
  typeArgumentSubstitutions,
  visibleTypeAlias,
  visibleTypeDeclaration,
} from "./type-alias-resolution.ts";
import type {
  TypeAliasEnvironment as LexicalTypeAliasEnvironment,
  TypeSubstitutions,
} from "./type-alias-resolution.ts";

const BUILT_INS = new Set([
  "Record",
  "Readonly",
  "Partial",
  "Required",
  "Pick",
  "Omit",
  "PropertyKey",
  "NonNullable",
]);
const TRANSPARENT_WRAPPERS = new Set([
  "Readonly",
  "Partial",
  "Required",
  "NonNullable",
]);

type ResolvedType = {
  readonly type: ESTree.TSType;
  readonly substitutions: TypeSubstitutions;
};

export type UnsafeDictionary = {
  readonly kind: "unsafe-dictionary";
  readonly unsafeValue: "any" | "empty-object" | "object" | "union" | "unknown";
};

export type WideningTargetKind =
  | "anonymous object"
  | "generic container"
  | "object"
  | "open dictionary"
  | "unknown";

export type WideningTarget = {
  readonly kind: WideningTargetKind;
};

export type TypeEnvironment = {
  readonly typeAliases: LexicalTypeAliasEnvironment;
};

export function createTypeEnvironment(
  program: ESTree.Program,
  visitorKeys: Readonly<Record<string, ReadonlyArray<string>>>
): TypeEnvironment {
  return {
    typeAliases: createTypeAliasEnvironment(program, visitorKeys),
  };
}

function typeReferenceName(type: ESTree.TSTypeReference): string | null {
  return type.typeName.type === "Identifier" ? type.typeName.name : null;
}

function isBuiltIn(
  name: string,
  use: ESTree.Node,
  environment: TypeEnvironment
): boolean {
  return (
    BUILT_INS.has(name) &&
    !hasVisibleTypeBinding(name, use, environment.typeAliases)
  );
}

function unwrapTransparentType(type: ESTree.TSType): ESTree.TSType {
  let current = type;
  while (
    current.type === "TSParenthesizedType" ||
    (current.type === "TSTypeOperator" && current.operator === "readonly")
  ) {
    current = current.typeAnnotation;
  }
  return current;
}

function isNeverType(type: ESTree.TSType): boolean {
  return unwrapTransparentType(type).type === "TSNeverKeyword";
}

function isEffectivelyEmptyMember(member: ESTree.TSSignature): boolean {
  return (
    member.type === "TSPropertySignature" &&
    member.optional &&
    member.typeAnnotation !== null &&
    member.typeAnnotation !== undefined &&
    isNeverType(member.typeAnnotation.typeAnnotation)
  );
}

function isEffectivelyEmptyTypeLiteral(type: ESTree.TSTypeLiteral): boolean {
  return (
    type.members.length === 0 || type.members.every(isEffectivelyEmptyMember)
  );
}

function isEffectivelyEmptyInterface(
  type: ESTree.TSInterfaceDeclaration
): boolean {
  return (
    type.extends.length === 0 &&
    (type.body.body.length === 0 ||
      type.body.body.every(isEffectivelyEmptyMember))
  );
}

function unsafeReferenceValue(
  reference: ESTree.TSTypeReference,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions,
  resolvingAliases: ReadonlySet<string>
): UnsafeDictionary["unsafeValue"] | null {
  const name = typeReferenceName(reference);
  if (name === null) {
    return null;
  }
  if (
    TRANSPARENT_WRAPPERS.has(name) &&
    isBuiltIn(name, reference, environment)
  ) {
    const wrapped = reference.typeArguments?.params[0];
    return wrapped === undefined
      ? null
      : unsafeDirectValue(
          wrapped,
          environment,
          substitutions,
          resolvingAliases
        );
  }
  const substitution = substitutions.get(name);
  if (substitution !== undefined) {
    return unsafeDirectValue(
      substitution.type,
      environment,
      substitution.substitutions,
      resolvingAliases
    );
  }
  const declaration = visibleTypeDeclaration(
    name,
    reference,
    environment.typeAliases
  );
  if (declaration?.type === "TSInterfaceDeclaration") {
    return isEffectivelyEmptyInterface(declaration) ? "empty-object" : null;
  }
  if (
    declaration?.type !== "TSTypeAliasDeclaration" ||
    resolvingAliases.has(name)
  ) {
    return null;
  }
  const nextSubstitutions = typeArgumentSubstitutions(
    declaration,
    reference,
    substitutions
  );
  if (nextSubstitutions === null) {
    return null;
  }
  const nextResolving = new Set(resolvingAliases);
  nextResolving.add(name);
  return unsafeDirectValue(
    declaration.typeAnnotation,
    environment,
    nextSubstitutions,
    nextResolving
  );
}

function unsafeDirectValue(
  type: ESTree.TSType,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions,
  resolvingAliases: ReadonlySet<string>
): UnsafeDictionary["unsafeValue"] | null {
  const unwrapped = unwrapTransparentType(type);
  if (unwrapped.type === "TSUnknownKeyword") {
    return "unknown";
  }
  if (unwrapped.type === "TSAnyKeyword") {
    return "any";
  }
  if (unwrapped.type === "TSObjectKeyword") {
    return "object";
  }
  if (
    unwrapped.type === "TSTypeLiteral" &&
    isEffectivelyEmptyTypeLiteral(unwrapped)
  ) {
    return "empty-object";
  }
  if (unwrapped.type === "TSUnionType") {
    return unwrapped.types.some(
      (member) =>
        unsafeDirectValue(
          member,
          environment,
          substitutions,
          resolvingAliases
        ) !== null
    )
      ? "union"
      : null;
  }
  if (unwrapped.type === "TSIntersectionType") {
    const unsafeMembers = unwrapped.types.map((member) =>
      unsafeDirectValue(member, environment, substitutions, resolvingAliases)
    );
    if (unsafeMembers.includes("any")) {
      return "any";
    }
    return unsafeMembers.length > 0 &&
      unsafeMembers.every((member) => member !== null)
      ? unsafeMembers[0]
      : null;
  }
  if (unwrapped.type !== "TSTypeReference") {
    return null;
  }
  return unsafeReferenceValue(
    unwrapped,
    environment,
    substitutions,
    resolvingAliases
  );
}

function genericInterfaceIndexValues(
  declaration: ESTree.TSInterfaceDeclaration,
  reference: ESTree.TSTypeReference,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions
): ReadonlyArray<ResolvedType> {
  const bindings = typeArgumentSubstitutions(
    declaration,
    reference,
    substitutions
  );
  if (bindings === null) {
    return [];
  }
  // Concrete unsafe signatures already report at the interface declaration.
  return declaration.body.body.flatMap(
    (member): ReadonlyArray<ResolvedType> => {
      if (
        member.type !== "TSIndexSignature" ||
        member.typeAnnotation === null
      ) {
        return [];
      }
      const value = member.typeAnnotation.typeAnnotation;
      return classifyUnsafeDictionaryValue(value, environment) === null
        ? [{ substitutions: bindings, type: value }]
        : [];
    }
  );
}

function dictionaryDeclarationValueTypes(
  name: string,
  reference: ESTree.TSTypeReference,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions,
  resolvingAliases: ReadonlySet<string>
): ReadonlyArray<ResolvedType> {
  const declaration = visibleTypeDeclaration(
    name,
    reference,
    environment.typeAliases
  );
  if (
    declaration?.type === "TSInterfaceDeclaration" &&
    declaration.typeParameters?.params.length
  ) {
    return genericInterfaceIndexValues(
      declaration,
      reference,
      environment,
      substitutions
    );
  }
  if (
    declaration?.type !== "TSTypeAliasDeclaration" ||
    resolvingAliases.has(name)
  ) {
    return [];
  }
  const nextSubstitutions = typeArgumentSubstitutions(
    declaration,
    reference,
    substitutions
  );
  if (nextSubstitutions === null) {
    return [];
  }
  const nextResolving = new Set(resolvingAliases);
  nextResolving.add(name);
  return dictionaryValueTypes(
    declaration.typeAnnotation,
    environment,
    nextSubstitutions,
    nextResolving
  );
}

function dictionaryReferenceValueTypes(
  reference: ESTree.TSTypeReference,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions,
  resolvingAliases: ReadonlySet<string>
): ReadonlyArray<ResolvedType> {
  const name = typeReferenceName(reference);
  if (name === null) {
    return [];
  }

  const substitution = substitutions.get(name);
  if (substitution !== undefined) {
    return dictionaryValueTypes(
      substitution.type,
      environment,
      substitution.substitutions,
      resolvingAliases
    );
  }

  if (
    (TRANSPARENT_WRAPPERS.has(name) || name === "Pick" || name === "Omit") &&
    isBuiltIn(name, reference, environment)
  ) {
    const inner = reference.typeArguments?.params[0];
    return inner === undefined
      ? []
      : dictionaryValueTypes(
          inner,
          environment,
          substitutions,
          resolvingAliases
        );
  }

  if (name === "Record" && isBuiltIn(name, reference, environment)) {
    const value = reference.typeArguments?.params[1] ?? null;
    return value === null ? [] : [{ type: value, substitutions }];
  }

  return dictionaryDeclarationValueTypes(
    name,
    reference,
    environment,
    substitutions,
    resolvingAliases
  );
}

function dictionaryValueTypes(
  type: ESTree.TSType,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions,
  resolvingAliases: ReadonlySet<string>
): ReadonlyArray<ResolvedType> {
  const unwrapped = unwrapTransparentType(type);

  if (unwrapped.type === "TSTypeLiteral") {
    return unwrapped.members.flatMap((member): ReadonlyArray<ResolvedType> =>
      member.type === "TSIndexSignature" && member.typeAnnotation !== null
        ? [{ type: member.typeAnnotation.typeAnnotation, substitutions }]
        : []
    );
  }

  if (unwrapped.type === "TSMappedType") {
    return unwrapped.typeAnnotation === null
      ? []
      : [{ type: unwrapped.typeAnnotation, substitutions }];
  }

  if (unwrapped.type !== "TSTypeReference") {
    return [];
  }
  return dictionaryReferenceValueTypes(
    unwrapped,
    environment,
    substitutions,
    resolvingAliases
  );
}

export function classifyUnsafeDictionaryValue(
  valueType: ESTree.TSType,
  environment: TypeEnvironment
): UnsafeDictionary | null {
  const unsafeValue = unsafeDirectValue(
    valueType,
    environment,
    new Map(),
    new Set()
  );
  return unsafeValue === null
    ? null
    : { kind: "unsafe-dictionary", unsafeValue };
}

export function classifyUnsafeDictionary(
  type: ESTree.TSType,
  environment: TypeEnvironment
): UnsafeDictionary | null {
  for (const valueType of dictionaryValueTypes(
    type,
    environment,
    new Map(),
    new Set()
  )) {
    const unsafeValue = unsafeDirectValue(
      valueType.type,
      environment,
      valueType.substitutions,
      new Set()
    );
    if (unsafeValue !== null) {
      return { kind: "unsafe-dictionary", unsafeValue };
    }
  }
  return null;
}

function classifyWideningReference(
  reference: ESTree.TSTypeReference,
  environment: TypeEnvironment
): WideningTarget | null {
  const name = typeReferenceName(reference);
  if (name === null) {
    return null;
  }
  if (
    TRANSPARENT_WRAPPERS.has(name) &&
    isBuiltIn(name, reference, environment)
  ) {
    const wrapped = reference.typeArguments?.params[0];
    return wrapped === undefined
      ? null
      : classifyWideningTarget(wrapped, environment);
  }
  if (name === "Record" && isBuiltIn(name, reference, environment)) {
    return hasBroadRecordKey(reference, environment, new Map())
      ? { kind: "open dictionary" }
      : null;
  }
  const alias = visibleTypeAlias(name, reference, environment.typeAliases);
  if (alias === null) {
    return null;
  }
  const substitutions = typeArgumentSubstitutions(alias, reference, new Map());
  if (substitutions === null) {
    return null;
  }
  const resolved = classifyAliasBroadTarget(
    alias.typeAnnotation,
    environment,
    substitutions,
    new Set([name])
  );
  if ((alias.typeParameters?.params.length ?? 0) > 0) {
    return resolved?.kind === "open dictionary"
      ? { kind: "generic container" }
      : null;
  }
  return resolved;
}

export function classifyWideningTarget(
  type: ESTree.TSType,
  environment: TypeEnvironment
): WideningTarget | null {
  const unwrapped = unwrapTransparentType(type);
  if (unwrapped.type === "TSUnknownKeyword") {
    return { kind: "unknown" };
  }
  if (unwrapped.type === "TSObjectKeyword") {
    return { kind: "object" };
  }
  if (unwrapped.type === "TSTypeLiteral") {
    return unwrapped.members.some(
      (member) => member.type === "TSIndexSignature"
    )
      ? { kind: "open dictionary" }
      : unwrapped.members.length > 0
        ? { kind: "anonymous object" }
        : null;
  }
  if (unwrapped.type === "TSMappedType") {
    return { kind: "open dictionary" };
  }
  if (unwrapped.type !== "TSTypeReference") {
    return null;
  }
  return classifyWideningReference(unwrapped, environment);
}

function hasBroadRecordKey(
  type: ESTree.TSTypeReference,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions
): boolean {
  const key = type.typeArguments?.params[0];
  return key === undefined || isBroadMappedKey(key, environment, substitutions);
}

function isBroadMappedKey(
  type: ESTree.TSType,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions,
  visitedAliases: ReadonlySet<string> = new Set()
): boolean {
  const unwrapped = unwrapTransparentType(type);
  if (
    unwrapped.type === "TSStringKeyword" ||
    unwrapped.type === "TSNumberKeyword" ||
    unwrapped.type === "TSSymbolKeyword"
  ) {
    return true;
  }
  if (unwrapped.type === "TSUnionType") {
    return unwrapped.types.some((member) =>
      isBroadMappedKey(member, environment, substitutions, visitedAliases)
    );
  }
  if (unwrapped.type !== "TSTypeReference") {
    return false;
  }
  const name = typeReferenceName(unwrapped);
  if (name === null) {
    return false;
  }
  const substitution = substitutions.get(name);
  if (substitution !== undefined) {
    return isBroadMappedKey(
      substitution.type,
      environment,
      substitution.substitutions,
      visitedAliases
    );
  }
  if (name === "PropertyKey" && isBuiltIn(name, unwrapped, environment)) {
    return true;
  }
  const alias = visibleTypeAlias(name, unwrapped, environment.typeAliases);
  if (
    alias === null ||
    (alias.typeParameters?.params.length ?? 0) > 0 ||
    visitedAliases.has(name)
  ) {
    return false;
  }
  const nextVisited = new Set(visitedAliases);
  nextVisited.add(name);
  return isBroadMappedKey(
    alias.typeAnnotation,
    environment,
    new Map(),
    nextVisited
  );
}

function classifyAliasBroadTarget(
  type: ESTree.TSType,
  environment: TypeEnvironment,
  substitutions: TypeSubstitutions,
  resolvingAliases: ReadonlySet<string>
): WideningTarget | null {
  const unwrapped = unwrapTransparentType(type);
  if (unwrapped.type === "TSUnknownKeyword") {
    return { kind: "unknown" };
  }
  if (unwrapped.type === "TSObjectKeyword") {
    return { kind: "object" };
  }
  if (unwrapped.type === "TSTypeLiteral") {
    return unwrapped.members.some(
      (member) => member.type === "TSIndexSignature"
    )
      ? { kind: "open dictionary" }
      : null;
  }
  if (unwrapped.type === "TSMappedType") {
    return isBroadMappedKey(unwrapped.constraint, environment, substitutions)
      ? { kind: "open dictionary" }
      : null;
  }
  if (unwrapped.type !== "TSTypeReference") {
    return null;
  }
  const name = typeReferenceName(unwrapped);
  if (name === null) {
    return null;
  }
  const substitution = substitutions.get(name);
  if (substitution !== undefined) {
    return classifyAliasBroadTarget(
      substitution.type,
      environment,
      substitution.substitutions,
      resolvingAliases
    );
  }
  if (
    TRANSPARENT_WRAPPERS.has(name) &&
    isBuiltIn(name, unwrapped, environment)
  ) {
    const wrapped = unwrapped.typeArguments?.params[0];
    return wrapped === undefined
      ? null
      : classifyAliasBroadTarget(
          wrapped,
          environment,
          substitutions,
          resolvingAliases
        );
  }
  if (name === "Record" && isBuiltIn(name, unwrapped, environment)) {
    return hasBroadRecordKey(unwrapped, environment, substitutions)
      ? { kind: "open dictionary" }
      : null;
  }
  const alias = visibleTypeAlias(name, unwrapped, environment.typeAliases);
  if (alias === null || resolvingAliases.has(name)) {
    return null;
  }
  const nextSubstitutions = typeArgumentSubstitutions(
    alias,
    unwrapped,
    substitutions
  );
  if (nextSubstitutions === null) {
    return null;
  }
  const nextResolving = new Set(resolvingAliases);
  nextResolving.add(name);
  return classifyAliasBroadTarget(
    alias.typeAnnotation,
    environment,
    nextSubstitutions,
    nextResolving
  );
}

export function isPopulatedObjectExpression(
  expression: ESTree.Expression
): boolean {
  let current = expression;
  while (
    current.type === "ParenthesizedExpression" ||
    current.type === "TSAsExpression" ||
    current.type === "TSTypeAssertion" ||
    current.type === "TSNonNullExpression"
  ) {
    current = current.expression;
  }
  return current.type === "ObjectExpression" && current.properties.length > 0;
}

export function isKnownEvidenceExpression(
  expression: ESTree.Expression
): boolean {
  let current = expression;
  while (
    current.type === "ParenthesizedExpression" ||
    current.type === "TSAsExpression" ||
    current.type === "TSTypeAssertion" ||
    current.type === "TSNonNullExpression" ||
    current.type === "TSSatisfiesExpression"
  ) {
    current = current.expression;
  }
  if (current.type === "ObjectExpression") {
    return true;
  }
  return (
    current.type === "ArrayExpression" ||
    current.type === "ArrowFunctionExpression" ||
    current.type === "ClassExpression" ||
    current.type === "FunctionExpression" ||
    current.type === "NewExpression" ||
    current.type === "Literal" ||
    current.type === "TemplateLiteral" ||
    current.type === "UnaryExpression"
  );
}
