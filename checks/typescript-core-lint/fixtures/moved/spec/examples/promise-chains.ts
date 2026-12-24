import type { Pending } from "../../code/main/runtime/foreign.ts"
import type { Derived } from "../../code/main/runtime/foreign.ts"
export const then = (p: Pending) => p.then((n) => n + 1)
export const caught = (p: Pending) => p.catch(() => 0)
export const finalized = (p: Pending) => p.finally(() => undefined)
export const like = (p: PromiseLike<number>) => p.then((n) => n + 1)
export const derived = (p: Derived) => p.then((n) => n + 1)
export const ordinary = (p: { readonly then: () => number }) => p.then()
