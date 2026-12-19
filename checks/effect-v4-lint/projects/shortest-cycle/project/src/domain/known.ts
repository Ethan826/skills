export const outer = (again: boolean): number => again ? long() : short()
const long = (): number => middle()
const middle = (): number => outer(false)
const short = (): number => outer(true)
