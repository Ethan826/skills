export const makePromise = () => new Promise<number>((resolve) => { resolve(1) })
export type Pending = Promise<number>
export const awaited = async (p: Pending): Promise<number> => await p
export const serialize = (n: number): string => {
  try {
    return JSON.stringify(n)
  } catch {
    return "invalid"
  }
}
export const next = (p: Pending) => p.then((n) => n + 1)
export class Derived extends Promise<number> {}
