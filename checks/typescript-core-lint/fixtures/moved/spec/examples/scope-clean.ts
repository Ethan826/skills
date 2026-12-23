export const settings = { retries: 3 }
export const walk = (n: number): number => n === 0 ? n : walk(n - 1)
