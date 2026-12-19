declare const bound: () => number
declare function ambient(): number
const stop = (): number => 0
export const call = (): number => bound() + ambient()
export const conditional = (again: boolean): number => (again ? call : stop)()
export class Field {
  declare readonly next: () => number
  run(): number { return this.next() }
}
