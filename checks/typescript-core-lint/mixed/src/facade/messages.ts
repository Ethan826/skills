export const head = (items: ReadonlyArray<string>) => items[0]
export const emptyList = (items: ReadonlyArray<string>) => items.length === 0
export const emptyText = ""
export const noItems: ReadonlyArray<string> = []
export const sum = (items: ReadonlyArray<number>) => items.reduce((left, right) => left + right, 0)
export const joined = (left: string, right: string) => left + right
