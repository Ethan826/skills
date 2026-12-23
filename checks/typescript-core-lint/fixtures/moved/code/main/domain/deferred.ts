interface Tagged {
  readonly _tag: string
}
export const tag = (value: Tagged): string => value._tag
export const hasTag = (value: object): boolean => "_tag" in value
export const isError = (value: unknown): boolean => value instanceof Error
export const head = (values: ReadonlyArray<string>): string | undefined => values[0]
export const size = (values: ReadonlyArray<string>): number => values.length
export const emptyString = ""
export const emptyArray: ReadonlyArray<string> = []
export const join = (left: string, right: string): string => left + right
