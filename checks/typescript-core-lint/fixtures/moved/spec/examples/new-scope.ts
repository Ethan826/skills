import { test } from "fixture-test"
const check = (n: number): boolean => n > 0
export const mutate = (date: Date): number => date.setTime(0)
export const execute = (code: string): unknown => eval(code)
export const equal = (a: number, b: number): boolean => a == b
export const next = (p: PromiseLike<number>) => p.then(check)
test.only("case")
export const mapped = (items: ReadonlyArray<number>) => items.map((n) => check(n))
