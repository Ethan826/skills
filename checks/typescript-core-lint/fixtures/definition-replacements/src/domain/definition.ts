type Text = string
export const empty: Text = ""
export const emptyArray = (): ReadonlyArray<never> => []
export type Option<T> = { readonly tag: "none" } | { readonly tag: "some"; readonly value: T }
export const isEmpty = (items: ReadonlyArray<unknown>): boolean => items.length === 0
const isNonEmpty = <T>(items: ReadonlyArray<T>): items is readonly [T, ...ReadonlyArray<T>] => !isEmpty(items)
export const head = <T>(items: ReadonlyArray<T>): Option<T> => {
  if (!isNonEmpty(items)) return { tag: "none" }
  const item = items[0]
  return { tag: "some", value: item }
}
