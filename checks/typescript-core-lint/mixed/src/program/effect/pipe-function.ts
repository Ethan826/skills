import { Effect, pipe as start } from "effect"
import { runPromise as run } from "effect/Effect"

export const main = Effect.succeed(1)
void start(main, run)
