import { value } from "../adapter/value.ts"
export const up = value
export const boom = (): never => { throw new Error("no") }
export const cast = (n: unknown) => n as number
// @ts-ignore
export const width: number = "wide"
export const accumulate = (values: ReadonlyArray<number>): number => {
  let total = 0
  for (const value of values) {
    total = total + value
  }
  return total
}
export const empty = ""
export const channel = "email"
import { test } from "fixture-test"
const check = (n: number): boolean => n > 0
export const mutate = (date: Date): number => date.setTime(0)
export const execute = (code: string): unknown => eval(code)
export const equal = (a: number, b: number): boolean => a == b
export const nextForeign = (p: PromiseLike<number>) => p.then(check)
test.only("case")
export const mapped = (items: ReadonlyArray<number>) => items.map((n) => check(n))
const asynchronous = async (n: number) => await Promise.resolve(n)
export const asyncCallee = (items: ReadonlyArray<number>) => items.map((n) => asynchronous(n))
export const asyncWrapper = (items: ReadonlyArray<number>) => items.map(async (n) => asynchronous(n))
