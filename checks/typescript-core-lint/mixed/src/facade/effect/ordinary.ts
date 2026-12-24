import { Array, Context, Effect, Layer, Option, Schema, String, pipe } from "effect"

export class Missing extends Schema.TaggedError<Missing>()("Missing", {
  id: Schema.String,
}) {}

export class Store extends Context.Service<Store, {
  readonly get: (id: string) => Effect.Effect<string, Missing>
}>()("mixed/Store") {}

export const load = Effect.fn("load")(function* (id: string) {
  const store = yield* Store
  return yield* store.get(id)
})

export const first = (texts: ReadonlyArray<string>): Option.Option<string> =>
  Array.head(texts)

export const size = (texts: ReadonlyArray<string>): number => Array.length(texts)

export const line = (texts: ReadonlyArray<string>): string =>
  pipe(texts, Array.join(", "), String.trim)

export const recovered = pipe(
  load("a"),
  Effect.catchTag("Missing", () => Effect.succeed("none")),
)

export const live = Layer.succeed(Store, { get: (id) => Effect.succeed(id) })

export const read = (get: () => PromiseLike<string>): Effect.Effect<string, unknown> =>
  Effect.tryPromise({ try: get, catch: (error) => error })
