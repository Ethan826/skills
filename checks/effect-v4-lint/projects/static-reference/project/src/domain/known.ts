const invoke = (fn: () => number): number => fn()
export class Walk {
  static walk(): number { return invoke(Walk.walk) }
}
