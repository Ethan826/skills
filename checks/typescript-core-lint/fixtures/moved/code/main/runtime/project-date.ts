export class Date {
  setTime(time: number): number { return time }
}
export const set = (date: Date) => date.setTime(0)
