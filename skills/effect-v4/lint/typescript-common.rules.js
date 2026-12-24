import js from "@eslint/js"
import functional from "eslint-plugin-functional"
import tseslint from "typescript-eslint"
import { recursionRule } from "./recursion.rule.js"

export const message = (selector, text) => ({ selector, message: text })
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")
export const nameRegExp = (names) => `/^(${names.map(escapeRegExp).join("|")})$/`

export const loops = (dialect) => [
  message("ForStatement", dialect === "effect" ? "Use Array.map / filter / Effect.forEach, not for." : "Use a named combinator such as Array.prototype.map or reduce."),
  message("ForInStatement", dialect === "effect" ? "Use Record.keys / Record.toEntries, not for...in." : "Use Object.keys or Object.entries to traverse a record."),
  message("ForOfStatement", dialect === "effect" ? "Use Array.map / Effect.forEach, not for...of." : "Use Array.prototype.map or another named combinator."),
  message("WhileStatement", dialect === "effect" ? "Use Array.unfold / Array.reduce or another combinator, not while." : "Use a named combinator instead of while."),
  message("DoWhileStatement", dialect === "effect" ? "Use Array.unfold / Array.reduce or another combinator, not do...while." : "Use a named combinator instead of do...while."),
]

export const failures = (dialect) => [
  message("TryStatement", dialect === "effect" ? "Use Effect.try / Effect.catchTag, not try/catch." : "Use an explicit failure value instead of try/catch."),
  message("ThrowStatement", dialect === "effect" ? "Use Effect.fail with a tagged error, not throw." : "Return a failure value; do not throw."),
]

export const asynchrony = [
  message("NewExpression[callee.name='Promise']", "No Promise in core code."),
  message("MemberExpression[object.name='Promise']", "No Promise in core code."),
  message("TSTypeReference[typeName.name='Promise']", "No Promise in core code."),
  message("AwaitExpression", "No await in core code."),
  message("FunctionDeclaration[async=true]", "No async function in core code."),
  message("FunctionExpression[async=true]", "No async function in core code."),
  message("ArrowFunctionExpression[async=true]", "No async function in core code."),
]

export const parsing = (dialect) => [
  message("MemberExpression[object.name='JSON']", dialect === "effect" ? "JSON.parse and JSON.stringify throw; use Schema.fromJsonString." : "Use a non-throwing JSON codec."),
]

const throwingSchema = [
  "decode", "decodeSync", "decodeUnknownSync", "encodeSync", "encodeUnknownSync",
  "decodePromise", "decodeUnknownPromise", "encodePromise",
  "encodeUnknownPromise", "asserts",
]

export const throwingSchemaImports = {
  name: "effect/Schema",
  importNames: throwingSchema,
  message: "Throwing or v3 Schema functions are banned; see the Schema.decode rule.",
}

export const effectFailures = [
  message("BinaryExpression[operator='instanceof']", "Use Match.tag or Schema.is, not instanceof."),
  message("MemberExpression[property.name='_tag']", "Do not read _tag; use Match.tag or a guard such as Schema.is."),
  message("BinaryExpression[operator='in'][left.value='_tag']", "Do not test for _tag; use Match.tag or a guard such as Schema.is."),
]

export const schemaMembers = (named) => message(
  `MemberExpression[object.name=${named("Schema")}][property.name=${nameRegExp(throwingSchema)}]`,
  "Schema.decode and the Sync, Promise and asserts forms throw or reject or are v3 names; use decodeUnknownEffect / decodeUnknownResult / decodeUnknownOption.",
)

export const getOrThrowMembers = (names) => message(
  `MemberExpression[object.name=${nameRegExp(names)}][property.name=/^getOrThrow/]`,
  "getOrThrow throws; use match or getOrElse.",
)

export const literalSchemas = (named) => {
  const schemaCallee = `CallExpression[callee.object.name=${named("Schema")}]`
  return [
    message(
      `${schemaCallee}[callee.property.name='Literals'] > ArrayExpression.arguments > :matches(Literal, TemplateLiteral).elements`,
      "Schema.Literals takes a named \`as const\` tuple, not inline literals; define a closed vocabulary once with Schema.Enum.",
    ),
    message(
      `${schemaCallee}[callee.property.name='Literals'] > CallExpression.arguments[callee.object.name=${named("Record")}][callee.property.name='values']`,
      "Schema.Literals over Record.values makes a plain record the definition; define the vocabulary with Schema.Enum.",
    ),
    message(
      `${schemaCallee}[callee.property.name='Literal'] > :matches(Literal, TemplateLiteral).arguments`,
      "Schema.Literal takes a vocabulary's member, such as Channel.enums.Email, not an inline literal.",
    ),
  ]
}

export const noRestrictedSyntax = (...groups) => ["error", ...groups.flat()]

// One selector per vocabulary, so the message names the constant to use.
export const bareNamesExcept = (vocabularies) => (module) =>
  vocabularies
    .filter((v) => v.module !== module)
    .map((v) =>
      message(
        `Literal[value=${nameRegExp(v.names)}]`,
        `Bare closed-vocabulary string: use ${v.constant} from ${v.module}.`,
      ),
    )

export const importRule = (layers, coreLayers, platformImports, paths, { keepEmptyEdges = false } = {}) => (layer) => {
  const edge = {
    group: Object.keys(layers)
      .filter((other) => other !== layer && !layers[layer].includes(other))
      .flatMap((other) => [`**/${other}`, `**/${other}/**`]),
    message: `${layer} may import only ${layers[layer].join(", ") || "nothing"} from the other layers.`,
  }
  return [
    "error",
    {
      paths: paths ?? [],
      patterns: [
        // The legacy dialect retains its edge setting even when the group
        // is empty. The TypeScript dialect accepts all-open layer tables.
        ...(keepEmptyEdges || edge.group.length > 0 ? [edge] : []),
        ...(coreLayers.includes(layer) && platformImports.length > 0
          ? [{ group: platformImports, message: `Core layers import no platform module (${platformImports.join(", ")}).` }]
          : []),
      ],
    },
  ]
}

export const platformImports = ["node:*", "bun", "bun:*"]

export const typescriptBlock = (projectRoot, project, syntax, extraRules = {}, settings = {}) => ({
  files: ["**/*.ts"],
  extends: [
    js.configs.recommended,
    ...tseslint.configs.strictTypeChecked,
    ...tseslint.configs.stylisticTypeChecked,
  ],
  languageOptions: { parserOptions: { project, tsconfigRootDir: projectRoot } },
  // An inline directive has no effect and is reported as a notice.
  linterOptions: { noInlineConfig: true },
  plugins: {
    functional,
    rigor: { rules: {
      "no-unbounded-recursion": recursionRule,
      ...extraRules,
    } },
  },
  rules: {
    "@typescript-eslint/ban-ts-comment": ["error", {
      "ts-expect-error": true,
      "ts-ignore": true,
      "ts-nocheck": true,
    }],
    "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
    "@typescript-eslint/no-non-null-assertion": "error",
    "@typescript-eslint/array-type": ["error", { default: "generic", readonly: "generic" }],
    "func-style": ["error", "expression"],
    "prefer-arrow-callback": "error",
    ...(syntax === undefined ? {} : { "no-restricted-syntax": syntax }),
    ...settings,
    "functional/no-loop-statements": "error",
    "functional/no-throw-statements": "error",
    "functional/no-let": "error",
    "functional/immutable-data": ["error", { ignoreClasses: "fieldsOnly" }],
  },
})

export const sourceBlock = (projectRoot, sourceRoot, boundedRecursions) => ({
  files: [`${sourceRoot}/**/*.ts`],
  rules: {
    "rigor/no-unbounded-recursion": ["error", { projectRoot, sourceRoot, boundedRecursions }],
    "@typescript-eslint/no-magic-numbers": ["error", {
      ignore: [0, 1],
      detectObjects: true,
      enforceConst: true,
      ignoreEnums: false,
      ignoreNumericLiteralTypes: false,
      ignoreReadonlyClassProperties: false,
      ignoreTypeIndexes: false,
    }],
  },
})

export const relaxedTestRules = {
  "functional/no-loop-statements": "off",
  "functional/no-let": "off",
  "functional/immutable-data": "off",
}
