import { Effect, pipe as effectPipe } from "effect"
import { NodeRuntime } from "@effect/platform-node"

export const main = Effect.succeed(1)
export const other = () => Effect.runSync(main)
{
  NodeRuntime.runMain(main)
}
void Effect.runPromise(main, Effect.runSync(Effect.succeed(undefined)))
NodeRuntime.runMain(main)
Effect.runSync(main)
effectPipe(main, Effect.runSync)
main.pipe((program) => program, Effect.runSync)
effectPipe(main, (program) => program, Effect.runSync)

const pipe = (program: Effect.Effect<number>, run: typeof Effect.runSync) => run(program)
pipe(main, Effect.runSync)
