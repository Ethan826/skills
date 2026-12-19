export class Walk {
  get value(): number { return entry() }
}
const instance = new Walk()
export const entry = (): number => instance.value
