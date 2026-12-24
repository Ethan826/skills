export const Channel = { Email: "email" }
export const empty = ""
export const emptyTemplate = ``
export const emptyArray: ReadonlyArray<string> = []
export const sum = (items: ReadonlyArray<number>): number => items.reduce((a, b) => a + b, 0)
export const sumRight = (items: ReadonlyArray<number>): number => items.reduceRight((a, b) => a + b, 1)
export const concat = (a: string, b: string): string => a + b
export const append = (a: string, b: string): string => {
  a += b
  return a
}
export const index = (items: ReadonlyArray<string>): string | undefined => items[0]
export const at = (items: ReadonlyArray<string>): string | undefined => items.at(0)
export const unpack = (items: ReadonlyArray<string>): string | undefined => {
  const [first] = items
  return first
}
export const isEmpty = (items: ReadonlyArray<string>): boolean => items.length === 0
export const apply = (f: () => () => string): string => f()()
import { test } from "fixture-test"
const check = (n: number): boolean => n > 0
export const mutate = (date: Date): number => date.setTime(0)
export const execute = (code: string): unknown => eval(code)
export const equal = (a: number, b: number): boolean => a == b
export const next = (p: PromiseLike<number>) => p.then(check)
test.only("case")
export const mapped = (items: ReadonlyArray<number>) => items.map((n) => check(n))
