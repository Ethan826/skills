export const accumulate = (values: ReadonlyArray<number>): number => {
  let total = 0
  const collected: Array<number> = []
  for (const value of values) {
    total = total + value
    collected.push(total)
  }
  return collected.length
}
export const loaded = await import("../../code/main/runtime/value.ts")
