export const outer = (): number => {
  const inner = (): number => outer()
  return inner()
}
