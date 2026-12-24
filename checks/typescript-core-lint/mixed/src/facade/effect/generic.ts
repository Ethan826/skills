export const bad = (text: unknown): string => {
  let result = ""
  result = result.concat(text as string)
  return result
}
