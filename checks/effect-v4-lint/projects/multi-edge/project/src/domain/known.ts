export const walk = (n: number): number => n === 0 ? walk(0) : walk(n - 1)
export const again = (): number => again()
