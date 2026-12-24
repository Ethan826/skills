interface Tagged {
  readonly _tag: string
}
export const tag = (value: Tagged): string => value._tag
export const hasTag = (value: object): boolean => "_tag" in value
export const isError = (value: unknown): boolean => value instanceof Error
export const size = (values: ReadonlyArray<string>): number => values.length
