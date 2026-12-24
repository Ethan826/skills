export const holes = (items: ReadonlyArray<string>): string | undefined => {
  const [, second] = items
  return second
}
export const defaulted = (items: ReadonlyArray<string>): string => {
  const [first = "fallback"] = items
  return first
}
export const rest = (items: ReadonlyArray<string>): ReadonlyArray<string> => {
  const [...remaining] = items
  return remaining
}
export const parameter = ([first]: ReadonlyArray<string>): string | undefined => first
export const assignment = (items: ReadonlyArray<string>, first: string | undefined): string | undefined => {
  ;[first] = items
  return first
}
export const regex = (match: RegExpExecArray): string | undefined => {
  const [, year] = match
  return year
}
export const regexFallback = (pattern: RegExp, text: string): string | undefined => {
  const [, year] = pattern.exec(text) ?? []
  return year
}
export const nestedAssignment = (items: readonly [ReadonlyArray<string>], first: string | undefined): string | undefined => {
  ;[[first]] = items
  return first
}
