import { Array } from "effect"
export const walk = (n: number): number => Array.map([n], walk).length
