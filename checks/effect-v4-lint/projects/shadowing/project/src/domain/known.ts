const walk = (): number => 0
const alias = walk
export const outer = (): number => {
  const walk = (): number => alias()
  return walk()
}
