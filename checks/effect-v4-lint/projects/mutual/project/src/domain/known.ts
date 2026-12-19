export const left = (n: number): number => right(n)
export const right = (n: number): number => left(n)
export const start = left(0)
