type Step = { next(this: void): number }
declare function make(): Step
const step = make()
const invoke = (fn: () => number): number => fn()
export const call = (): number => step.next()
export const callback = (): number => invoke(step.next)
type Handlers = { [K in "next"]: () => number }
declare function mapped(): Handlers
const handlers = mapped()
export const mappedCall = (): number => handlers.next()
interface Indexed {
  readonly [name: string]: () => number
  readonly required: () => number
}
export const indexed = (handlers: Indexed): number => handlers.next()
