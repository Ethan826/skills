/** @param {unknown} value @returns {value is string} */
export const validPath = value =>
  typeof value === "string" && value.length > 0 &&
  !/[\\*?{}\[\]!\u0000-\u001f\u007f]/u.test(value) &&
  !/[@+]\(/u.test(value) && !/^[A-Za-z]:/u.test(value) &&
  value.split("/").every(segment =>
    segment !== "" && segment !== "." && segment !== "..")

/** @param {unknown} value */
export const requireSourceRoot = value => {
  if (!validPath(value)) throw new TypeError("invalid-source-root")
  return value
}

/** @param {unknown} value @returns {value is []} */
export const emptyApprovals = value =>
  Array.isArray(value) && value.length === 0 && Object.keys(value).length === 0

/** @param {unknown} value */
export const requireApprovals = value => {
  if (!emptyApprovals(value)) throw new TypeError("invalid-bounded-recursions")
  return value
}

/** @param {unknown} value @returns {value is Record<string, unknown>} */
export const record = value =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/** @param {unknown} value @param {string[]} names */
export const exactKeys = (value, names) =>
  record(value) && Object.keys(value).length === names.length &&
  names.every(name => Object.hasOwn(value, name))

/** @param {unknown} value */
export const approvalManifest = value => {
  if (!record(value) ||
      !exactKeys(value, ["schemaVersion", "boundedRecursions"]) ||
      value.schemaVersion !== 1) {
    throw new TypeError("invalid-approvals-manifest")
  }
  return requireApprovals(value.boundedRecursions)
}

/** @typedef {{projectRoot: string, sourceRoot: string, boundedRecursions: []}}
 * Options */

/** @param {unknown} value @returns {Options} */
export const ruleOptions = value => {
  if (!record(value) || !exactKeys(value,
    ["projectRoot", "sourceRoot", "boundedRecursions"]) ||
    typeof value.projectRoot !== "string" || !value.projectRoot.length) {
    throw new TypeError("invalid-rule-options")
  }
  return { projectRoot: value.projectRoot,
    sourceRoot: requireSourceRoot(value.sourceRoot),
    boundedRecursions: requireApprovals(value.boundedRecursions) }
}

const singleFlags = ["--root", "--source-root", "--approvals", "--min-files"]

/** @param {string[]} argumentsList */
const collectFlags = argumentsList => {
  /** @type {Map<string, string>} */
  const single = new Map()
  /** @type {Set<string>} */
  const expected = new Set()
  for (let index = 0; index < argumentsList.length; index += 2) {
    const name = argumentsList[index]
    const value = argumentsList[index + 1]
    if (!name || !value || value.startsWith("--")) {
      throw new TypeError("missing-flag-value")
    }
    if (name === "--expect-file") {
      if (!validPath(value) || !value.endsWith(".ts") || expected.has(value)) {
        throw new TypeError("invalid-expect-file")
      }
      expected.add(value)
    } else {
      if (!singleFlags.includes(name) || single.has(name)) {
        throw new TypeError("unknown-or-duplicate-flag")
      }
      single.set(name, value)
    }
  }
  return { single, expected }
}

/** @param {string[]} argumentsList */
export const parseFlags = argumentsList => {
  const { single, expected } = collectFlags(argumentsList)
  const root = single.get("--root")
  const approvals = single.get("--approvals")
  const minimum = single.get("--min-files")
  const sourceRoot = requireSourceRoot(single.get("--source-root"))
  if (!root || !approvals || !minimum || !expected.size) {
    throw new TypeError("missing-required-flag")
  }
  const minFiles = Number(minimum)
  if (!/^[1-9][0-9]*$/u.test(minimum) || !Number.isSafeInteger(minFiles)) {
    throw new TypeError("invalid-min-files")
  }
  return { root, approvals, sourceRoot, minFiles,
    expected: [...expected].sort() }
}
