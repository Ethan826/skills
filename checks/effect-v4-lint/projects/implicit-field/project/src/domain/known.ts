const walk = (): number => 0
const invoke = (next: () => number): number => next()
export class Field {
  readonly value = invoke(walk)
}
