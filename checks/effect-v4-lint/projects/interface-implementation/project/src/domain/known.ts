export interface Walker { walk(): number }
export const entry = (walker: Walker): number => walker.walk()
export class Walk implements Walker {
  walk(): number { return entry(this) }
}
