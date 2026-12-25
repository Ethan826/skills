import { isBuiltin } from "node:module"

export const builtinName = (name) => {
  if (name === "bun" || name.startsWith("bun:")) return name
  if (isBuiltin(name)) return name.startsWith("node:") ? name : `node:${name}`
}

export const effectModule = (value) =>
  typeof value === "string" && (value === "effect" || value.startsWith("effect/") || value.startsWith("@effect/"))

const within = (file, root) => file.startsWith(root + "/")

// Places use project-relative POSIX paths. The resolver supplies real paths for targets.
export const importPlace = (options, file) => {
  if (file === ".." || file.startsWith("../") || file.startsWith("/") || /^[A-Za-z]:\//u.test(file)) {
    return { kind: "outside", label: "outside the project" }
  }
  if (within(file, options.testRoot)) return { kind: "test", label: "tests" }
  const effectRoot = options.effectRoots.find((root) => within(file, root))
  if (options.toolRoots.some((root) => within(file, root))) return { kind: "tool", label: "tools", effectRoot }
  if (within(file, options.sourceRoot)) {
    const layer = options.layerNames.find((name) => within(file, `${options.sourceRoot}/${name}`))
    return layer
      ? { kind: "layer", layer, label: `layer ${layer}`, effectRoot }
      : { kind: "unlayered", label: "source outside declared layers" }
  }
  return { kind: "elsewhere", label: "elsewhere in the project" }
}

const names = (list) => list.length ? list.join(", ") : "none"

export const packagePart = (name) => name.split("/").slice(0, name.startsWith("@") ? 2 : 1).join("/")

const usesPackageName = (specifier, owner) => {
  const written = packagePart(specifier)
  const types = `@types/${written.replace(/^@/u, "").replace("/", "__")}`
  return written === owner || types === owner
}

export const importProblem = (options, from, target) => {
  const { kind, name } = target
  if (kind === "computed") {
    if (from.kind === "layer" || from.kind === "tool") {
      return `Import from ${from.label} has a computed specifier. Use a literal module name.`
    }
    return
  }
  if (kind === "unresolved") return `Import from ${from.label} cannot resolve "${name}". Use a resolvable module name.`
  if (kind === "external") {
    if (target.packageName && !usesPackageName(name, target.packageName)) {
      return `Import from ${from.label} reaches package "${target.packageName}" as "${name}". Use the package's own name.`
    }
    if (from.kind === "layer") {
      const allowed = options.externalImports[from.layer]
      if (!allowed.some((entry) => (builtinName(entry) ?? entry) === name)) {
        return `Import from ${from.label} reaches external module "${name}". Allowed external names: ${names(allowed)}.`
      }
    }
    if (from.kind === "test" && !options.testExternalNames.has(name) && !effectModule(name)) {
      return `Import from tests reaches external module "${name}". Allowed external names: Effect and the names in testImports or externalImports.`
    }
    return
  }
  const to = target.place
  const edge = `Import from ${from.label} reaches ${to.label}`
  if (to.kind === "outside") return `${edge}. Local imports must stay inside the project.`
  if (from.kind === "layer") {
    const allowed = [from.layer, ...options.layers[from.layer].filter((layer) => layer !== from.layer)]
    if (to.kind !== "layer" || !allowed.includes(to.layer)) {
      return `${edge}. Allowed layers: ${names(allowed)}.`
    }
    if (!from.effectRoot && to.effectRoot) {
      return `${edge} inside Effect root ${to.effectRoot}. Source may enter an Effect root only from an Effect root.`
    }
  }
  if (from.kind === "tool" && !["layer", "unlayered", "tool"].includes(to.kind)) {
    return `${edge}. Tools may import only source and tools.`
  }
  if (from.kind === "test" && to.kind === "elsewhere") {
    return `${edge}. Tests may import only source, tests and tools.`
  }
}
