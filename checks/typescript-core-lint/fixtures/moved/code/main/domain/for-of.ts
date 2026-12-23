export const first = (values: ReadonlyArray<number>): number => {
  for (const value of values) return value
  return 0
}
