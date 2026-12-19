const produce = (): (() => number) => walk
export const walk = (): number => produce()()
