import { absent } from "./absent"
export const imported = (): number => absent()
export const local = (): number => missing()
const first: { next: unknown } = { next: first }
const consume = (input: { next: unknown }): unknown => input.next
export const aggregate = (): unknown => consume(first)
declare const arbitrary: unknown
export const unknownFlow = (): number => arbitrary.next()
declare const loose: ReturnType<typeof JSON.parse>
export const anyFlow = (): number => loose.next()
export class Local {
  method(): number { return this.missing() }
}
