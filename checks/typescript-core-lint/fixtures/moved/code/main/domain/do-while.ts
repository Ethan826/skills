export const spin = (n: number): number => {
  do {
    if (n > 0) return n
  } while (n < 0)
  return 0
}
