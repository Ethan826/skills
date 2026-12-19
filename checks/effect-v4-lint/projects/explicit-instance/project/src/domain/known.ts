export class Walk {
  walk(): number { return entry() }
}
const instance = new Walk()
export const entry = (): number => instance.walk()
