const stop = (): number => 0
let alias = stop
const holder = { next: stop }
const name = "next"
export const walk = (fn: () => number): number => alias() + holder[name]() + fn()
const produce = (): (() => number) => stop
const stored = produce()
export const later = (): number => stored()
