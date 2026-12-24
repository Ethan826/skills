export type EmptyText = ""
export type EmptyTuple = []
export interface EmptyProperty { readonly "": string }
export const string = (value: string): string | undefined => value[0]
export const stringAt = (value: string): string | undefined => value.at(0)
export const stringEmpty = (value: string): boolean => value.length === 0
export const record = (value: Record<0, string>): string => value[0]
export const typed = (value: Uint8Array): number | undefined => value[0]
export const typedAt = (value: Uint8Array): number | undefined => value.at(0)
export const typedLength = (value: Uint8Array): boolean => value.length === 0
export const setSize = (value: ReadonlySet<string>): boolean => value.size === 0
interface Other {
  readonly at: (index: number) => string
  readonly length: number
  readonly reduce: (combine: (a: number, b: number) => number, seed: number) => number
}
export const otherAt = (value: Other): string => value.at(0)
export const otherLength = (value: Other): boolean => value.length === 0
export const otherReduce = (value: Other): number => value.reduce((a, b) => a + b, 0)
export const tuple = (pair: readonly [string, number]): string => {
  const [first] = pair
  return first
}
export const entries = (record: Record<string, number>): ReadonlyArray<string> =>
  Object.entries(record).map(([key, value]) => `${key}: ${value.toString()}`)
export const single = (items: ReadonlyArray<string>): boolean => items.length === 1
export const mean = (items: ReadonlyArray<number>, total: number): number => total / items.length
export const nested = (f: () => string, g: (text: string) => number): number => g(f())
export const typedReduce = (items: Uint8Array): number => items.reduce((a, b) => a + b, 0)
export const or = (items: ReadonlyArray<string>, ready: boolean): number | boolean => ready || items.length
export const overrideLength = (items: ReadonlyArray<string>, override: number): number => override || items.length
export const readyLength = (items: ReadonlyArray<string>, ready: boolean): number | boolean => ready && items.length
export const tagged = (css: (parts: TemplateStringsArray) => string): string => css``
