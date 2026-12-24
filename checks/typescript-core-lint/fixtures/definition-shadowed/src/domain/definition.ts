export const head = (items: ReadonlyArray<ReadonlyArray<string>>): ReadonlyArray<string | undefined> =>
  items.map((items) => items[0])
