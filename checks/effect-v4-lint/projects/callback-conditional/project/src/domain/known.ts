const invoke = (fn: () => number): number => fn()
const stop = (): number => 0
export const walk = (again: boolean): number =>
  invoke(again ? () => walk(again) : stop)
