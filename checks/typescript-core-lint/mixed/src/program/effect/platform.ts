import { Effect, Layer, pipe } from "effect"
import { NodeRuntime } from "@effect/platform-node"

const program = Effect.succeed(1)
const AppLayer = Layer.empty
export const main = pipe(program, Effect.provide(AppLayer))
NodeRuntime.runMain(main)
