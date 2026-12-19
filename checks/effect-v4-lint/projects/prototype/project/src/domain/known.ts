export class Walk {
  step(): number { return 0 }
}
Walk.prototype.step = (): number => 1
const instance = new Walk()
export const entry = (): number => instance.step()
