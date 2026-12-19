const stop = (): number => 0
const base = { next: stop }
const spread = { ...base }
export const spreadCall = (): number => spread.next()
const key = "next"
const computed = { [key]: stop }
export const computedCall = (): number => computed.next()
const make = () => ({ next: stop })
export const arbitrary = (): number => make().next()
const absent: { next?: () => number } = {}
export const absentCall = (): number => absent.next?.() ?? 0
const { next } = base
export const destructured = (): number => next()
const invoke = (handler: { next: () => number }): number => handler.next()
export const spreadHandler = (): number => invoke({ ...base })
export const accessorHandler = (): number =>
  invoke({ get next(): () => number { return stop } })
export class Field {
  mutable = stop
  get action(): () => number { return stop }
  run(): number { return this.mutable() + this.action() }
  static [key](): number { return 0 }
}
export const computedMethod = (): number => Field.next()
const makeField = (): Field => new Field()
export const arbitraryClass = (): number => makeField().run()
export class Child extends Field {
  constructor() { super(); stop() }
}
export const reflect = (): boolean => Reflect.setPrototypeOf({}, {})
const holder = {
  get next(): () => number { return stop },
  set next(value: () => number) { value() },
}
export const ambiguousCall = (): number => holder.next()
export const withThis = {
  [key]: stop,
  run(): number { return this.next() },
}
const written = { next: stop }
written[key] = stop
