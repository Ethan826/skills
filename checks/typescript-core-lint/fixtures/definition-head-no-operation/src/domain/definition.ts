export const head = (items: ReadonlyArray<string>): string | undefined => items.find((item) => item.length > 0)
