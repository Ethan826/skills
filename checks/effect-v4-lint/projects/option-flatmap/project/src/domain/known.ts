import { Option } from "effect"
export const walk = (n: number): Option.Option<number> =>
  n === 0 ? Option.some(n) : Option.flatMap(Option.some(n - 1), walk)
