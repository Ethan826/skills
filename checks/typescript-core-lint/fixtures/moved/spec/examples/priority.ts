export const accumulate = (values: ReadonlyArray<number>): number => {
  let total = 0
  const collected: Array<number> = []
  for (const value of values) {
    total = total + value
    collected.push(total)
  }
  return collected.length
}
export const Priority = { Urgent: "urgent" }
export const bad = "email"
export const serialize = (n: number): string => JSON.stringify(n)
