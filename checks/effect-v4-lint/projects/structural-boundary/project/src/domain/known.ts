export interface Walker { walk(): number }
export const entry = (walker: Walker): number => walker.walk()
export class Walk {
  walk(): number { return entry(this) }
}
