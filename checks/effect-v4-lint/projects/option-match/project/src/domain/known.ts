import { Option } from "effect"
const stop = (): number => 0
export const walk = (n: number): number =>
  Option.match(Option.some(n), { onNone: stop, onSome: walk })
