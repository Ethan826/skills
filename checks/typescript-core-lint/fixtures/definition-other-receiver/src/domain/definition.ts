const other: ReadonlyArray<string> = ["value"]
export const head = (items: ReadonlyArray<string>): string | undefined => items.find((value) => value === other[0])
