import { Effect, pipe } from "effect"

const program = Effect.succeed(1)
export const main = Effect.succeed({
  piped: pipe(program, Effect.runSync),
  member: program.pipe(Effect.runSync),
  go: Effect.runPromise,
})
await main.pipe(Effect.runPromise)
