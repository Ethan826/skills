import { Effect, pipe } from "effect"
import { runPromise as renamed } from "effect/Effect"

export { renamed }
export { runSync } from "effect/Effect"
export type Runner = typeof Effect.runPromise
export type AliasedRunner = typeof renamed
export const names = { renamed: 1 }

const program = Effect.succeed(1)
void pipe(program, Effect.runPromise)
void program.pipe(Effect.runPromise)
export const go = Effect.runPromise
export const goRenamed = renamed
export const shorthand = { renamed }
