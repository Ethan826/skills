import { imported } from "./unary.ts"
const check = (n: number): boolean => n > 0
const optional = (n: number, other?: number): boolean => n > (other ?? 0)
const extra = (n: number, other: number): boolean => n > other
const rest = (...items: Array<number>): boolean => items.length > 1
const generic = <T>(n: T): T => n
const defaulted = (n = 0): boolean => n > 0
declare function contextual(this: unknown, n: number): boolean
declare function repeat(n: number): (s: string) => string
declare function repeat(s: string, n: number): string
export const expression = (items: ReadonlyArray<number>) => items.map((n) => check(n))
export const block = (items: ReadonlyArray<number>) => items.map((n) => { return check(n) })
export const parameter = (items: ReadonlyArray<number>, f: (n: number) => boolean) => items.map((n) => f(n))
export const viaImport = (items: ReadonlyArray<number>) => items.map((n) => imported(n))
export const indirect: (n: number) => boolean = (n) => check(n)
export const annotated = (items: ReadonlyArray<number>) => items.map((n: number) => check(n))
export const returnType = (items: ReadonlyArray<number>) => items.map((n): boolean => check(n))
export const two = (items: ReadonlyArray<number>) => items.map((n, index) => check(n))
export const extraArgument = (items: ReadonlyArray<number>, nothing: readonly []) => items.map((n) => check(n, ...nothing))
export const differentArgument = (items: ReadonlyArray<number>, fixed: number) => items.map((n) => check(n + fixed))
export const throughMember = (items: ReadonlyArray<number>) => items.map((n) => Number.isInteger(n))
export const parse = (items: ReadonlyArray<string>) => items.map((s) => parseInt(s))
export const optionalSecond = (items: ReadonlyArray<number>) => items.map((n) => optional(n))
export const overloaded = (items: ReadonlyArray<number>) => items.map((n) => repeat(n))
export const variadic = (items: ReadonlyArray<number>) => items.map((n) => rest(n))
export const polymorphic = (items: ReadonlyArray<number>) => items.map((n) => generic(n))
export const defaultParameter = (items: ReadonlyArray<number>) => items.map((n) => defaulted(n))
export const receiver = (items: ReadonlyArray<number>) => items.map((n) => contextual(n))
export const lateRead = (items: ReadonlyArray<number>) => items.map((n) => late(n))
const late = (n: number): boolean => n > 0
declare function declared(n: number): boolean
export const viaDeclaration = (items: ReadonlyArray<number>) => items.map((n) => declared(n))
export const defaultBinding = (run: (f: (n?: number) => boolean) => boolean) => run((n = 0) => check(n))
export const multiStatement = (items: ReadonlyArray<number>) => items.map((n) => { check(n); return check(n) })
export const exactTwo = (items: ReadonlyArray<number>, second: number) => items.map((n) => extra(n, second))
export const optionalSingle = (items: ReadonlyArray<number>, f: (n?: number) => boolean) => items.map((n) => f(n))
export const withTypeParameter = (items: ReadonlyArray<number>, f: (n: unknown) => boolean) => items.map(<T,>(n) => f(n))
export const otherIdentifier = (items: ReadonlyArray<number>, fixed: number) => items.map((n) => check(fixed))
type Self = (input: Self) => boolean
export const self = (items: ReadonlyArray<Self>) => items.map((n) => n(n))
export const mutableBinding = (items: ReadonlyArray<number>) => {
  let mutable = check
  if (items.length === 1) mutable = imported
  return items.map((n) => mutable(n))
}
export const noCall = (items: ReadonlyArray<number>) => items.map((n) => n)
export const negated = (items: ReadonlyArray<number>) => items.map((n) => !check(n))
export const invoked = (value: number, f: (n: unknown) => boolean) => ((n) => f(n))(value)
