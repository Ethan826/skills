export const change = (rows: Array<number>, value: number, source: readonly [number]): number | undefined => {
  rows[0] = value
  rows[0] += value
  rows[0]++
  delete rows[0]
  ;[rows[0]] = source
  return rows[0]
}
