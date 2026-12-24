import { Effect, Layer, ManagedRuntime } from "effect"
import { runPromise as renamed } from "effect/Effect"
import { NodeRuntime } from "@effect/platform-node"

const program = Effect.succeed(1)
const runtime = ManagedRuntime.make(Layer.empty)

export const runCallback = () => Effect.runCallback(program)
export const runFork = () => Effect.runFork(program)
export const runPromise = () => Effect.runPromise(program)
export const runPromiseExit = () => Effect.runPromiseExit(program)
export const runSync = () => Effect.runSync(program)
export const runSyncExit = () => Effect.runSyncExit(program)
export const runCallbackWith = (...args: Parameters<typeof Effect.runCallbackWith>) => Effect.runCallbackWith(...args)
export const runForkWith = (...args: Parameters<typeof Effect.runForkWith>) => Effect.runForkWith(...args)
export const runPromiseWith = (...args: Parameters<typeof Effect.runPromiseWith>) => Effect.runPromiseWith(...args)
export const runPromiseExitWith = (...args: Parameters<typeof Effect.runPromiseExitWith>) => Effect.runPromiseExitWith(...args)
export const runSyncWith = (...args: Parameters<typeof Effect.runSyncWith>) => Effect.runSyncWith(...args)
export const runSyncExitWith = (...args: Parameters<typeof Effect.runSyncExitWith>) => Effect.runSyncExitWith(...args)
export const managedRunCallback = () => runtime.runCallback(program)
export const managedRunFork = () => runtime.runFork(program)
export const managedRunPromise = () => runtime.runPromise(program)
export const managedRunPromiseExit = () => runtime.runPromiseExit(program)
export const managedRunSync = () => runtime.runSync(program)
export const managedRunSyncExit = () => runtime.runSyncExit(program)
export const renamedRun = () => renamed(program)
export const launch = (): void => { NodeRuntime.runMain(program) }
