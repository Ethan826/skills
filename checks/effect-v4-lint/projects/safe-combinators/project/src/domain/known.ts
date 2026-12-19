import { Array, Iterable, Option } from "effect"
const step = (n: number): Option.Option<readonly [number, number]> =>
  n === 0 ? Option.none() : Option.some([n, n - 1])
const add = (a: number, b: number): number => a + b
export const values = Array.unfold(1, step)
export const sum = Array.reduce(values, 0, add)
export const right = Array.reduceRight(values, 0, add)
export const iterable = Iterable.unfold(1, step)
