export const head = (items: ReadonlyArray<string>): string | undefined =>
  items.length === 0 ? undefined : items[0]
export const isEmpty = (items: ReadonlyArray<string>): boolean => items.length === 0
