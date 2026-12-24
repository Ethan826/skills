export const mutable = (items: Array<string>): string | undefined => items[0]
export const pair = (items: readonly [string, number]): string => items[0]
export const pairAt = (items: readonly [string, number]): string | number | undefined => items.at(0)
export const union = (items: ReadonlyArray<string> | Record<0, string>): string | undefined => items[0]
export const constrained = <T extends ReadonlyArray<string>>(items: T, fallback: T): string | undefined => items[0] ?? fallback.at(1)
interface Extended extends ReadonlyArray<string> { readonly name: string }
export const extended = (items: Extended): string | undefined => items[0]
export const match = (items: RegExpMatchArray): string | undefined => items[0]
export const zeroEqual = (items: ReadonlyArray<string>): boolean => items.length === 0
export const zeroNotEqual = (items: ReadonlyArray<string>): boolean => items.length !== 0
export const looseEqual = (items: ReadonlyArray<string>): boolean => items.length == 0
export const looseNotEqual = (items: ReadonlyArray<string>): boolean => items.length != 0
export const greater = (items: ReadonlyArray<string>): boolean => items.length > 0
export const atMost = (items: ReadonlyArray<string>): boolean => items.length <= 0
export const less = (items: ReadonlyArray<string>): boolean => items.length < 1
export const atLeast = (items: ReadonlyArray<string>): boolean => items.length >= 1
export const reverse = (items: ReadonlyArray<string>): boolean => 0 < items.length
export const reverseOne = (items: ReadonlyArray<string>): boolean => 1 > items.length
export const condition = (items: ReadonlyArray<string>): boolean => {
  if (items.length) return true
  return false
}
export const conditional = (items: ReadonlyArray<string>): string => items.length ? "yes" : "no"
export const negated = (items: ReadonlyArray<string>): boolean => !items.length
export const and = (items: ReadonlyArray<string>, ready: boolean): number | boolean => items.length && ready
export const logicalConditional = (items: ReadonlyArray<string>, ready: boolean): string => ready && items.length ? "a" : "b"
export const trueSeed = (items: ReadonlyArray<number>): boolean => items.reduce<boolean>((a, b) => a && b > 0, true)
export const falseSeed = (items: ReadonlyArray<number>): boolean => items.reduceRight<boolean>((a, b) => a || b > 0, false)
export const objectSeed = (items: ReadonlyArray<number>): Record<string, number> => items.reduce<Record<string, number>>((a) => a, {})
export const stringSeed = (items: ReadonlyArray<string>): string => items.reduce((a) => a, "")
export const arraySeed = (items: ReadonlyArray<string>): ReadonlyArray<string> => items.reduceRight<ReadonlyArray<string>>((a) => a, [])
export const templateSeed = (items: ReadonlyArray<string>): string => items.reduce((a) => a, ``)
export const mixed = (a: string, b: number): string => a + b
export const objectKey = { "": "value" }
export const computedKey = { [""]: "value" }
export class EmptyKey {
  readonly "" = "value"
}
export const nullable = (items: ReadonlyArray<string> | undefined): string | undefined => items?.[0]
export const nullableLength = (items: ReadonlyArray<string> | undefined): boolean => items?.length === 0
export const logicalIf = (items: ReadonlyArray<string>, ready: boolean): boolean => {
  if (ready || items.length) return true
  return false
}
export const logicalNegated = (items: ReadonlyArray<string>, ready: boolean): boolean => !(ready && items.length)
export const logicalNested = (items: ReadonlyArray<string>, ready: boolean, other: boolean): string => (ready || (other && items.length)) ? "a" : "b"
