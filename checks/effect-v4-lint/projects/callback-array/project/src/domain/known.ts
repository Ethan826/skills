const accept = (_fns: ReadonlyArray<() => number>): number => 0
export const walk = (): number => accept([walk])
