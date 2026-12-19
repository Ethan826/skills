const accept = (fn: (() => number) | false): number => fn ? fn() : 0
export const walk = (again: boolean): number => accept(again && (() => walk(again)))
