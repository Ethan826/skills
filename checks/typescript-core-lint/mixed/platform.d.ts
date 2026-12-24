// A typed stand-in for the platform package. Installing the real one would add
// a dependency that this repository does not track.
declare module "@effect/platform-node" {
  import type { Effect } from "effect"
  export const NodeRuntime: {
    readonly runMain: <A, E>(effect: Effect.Effect<A, E>) => void
  }
}
