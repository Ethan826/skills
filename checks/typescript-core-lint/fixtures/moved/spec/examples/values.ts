export const index = (items: ReadonlyArray<string>): string | undefined => items[0]
export const at = (items: ReadonlyArray<string>): string | undefined => items.at(0)
export const tuple = (items: readonly [string, number]): string => items[0]
export const add = (a: string, b: string): string => a + b
export const append = (a: string, b: string): string => {
  a += b
  return a
}
export const tupleAt = (items: readonly [string, number]): string | number | undefined => items.at(0)
