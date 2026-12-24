export const empty = ""
export const template = ``
export const array: ReadonlyArray<number> = []
export const sum = (items: ReadonlyArray<number>): number => items.reduce((a, b) => a + b, 0)
export const sumRight = (items: ReadonlyArray<number>): number => items.reduceRight((a, b) => a + b, 1)
export const unpack = (items: ReadonlyArray<string>): string | undefined => {
  const [first] = items
  return first
}
export const isEmpty = (items: ReadonlyArray<string>): boolean => items.length === 0
export const apply = (f: () => () => string): string => f()()
