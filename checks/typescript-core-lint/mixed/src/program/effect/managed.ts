import { Effect, Layer, ManagedRuntime } from "effect"

const runtime = ManagedRuntime.make(Layer.empty)
export const main = (request: string) => runtime.runPromise(Effect.succeed(request))
