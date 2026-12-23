export const accumulate = (values: ReadonlyArray<number>): number => {
  let total = 0
  const collected: Array<number> = []
  for (const value of values) {
    total = total + value
    collected.push(total)
  }
  return collected.length
}
export const boom = (): never => {
  throw new Error("no")
}
