const invoke = (fn: () => number): number => fn()
export const walk = (): number => invoke(alias)
const middle = walk
const alias = middle
