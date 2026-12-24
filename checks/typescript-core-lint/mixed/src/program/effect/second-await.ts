import { Effect } from "effect"

export const main = Effect.succeed(1)
void Effect.runPromise(main)
await Effect.runPromise(main)
