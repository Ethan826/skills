const invoke = (fn: () => number): number => fn()
export const walk = (): number => invoke(walk satisfies () => number)
