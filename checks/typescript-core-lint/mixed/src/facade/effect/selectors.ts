import { Effect, Option, Record, Result, Schema } from "effect"
import { decodeUnknownSync } from "effect/Schema"
import { Effect as FX, Schema as S } from "effect"

const Colors = { Red: "red" } as const
export const instance = (value: unknown): boolean => value instanceof Date
export const tag = (value: { readonly _tag: string }): string => value._tag
export const hasTag = (value: object): boolean => "_tag" in value
export const sync = Schema.decodeUnknownSync(Schema.String)
export const imported = decodeUnknownSync(Schema.String)
export const option = Option.getOrThrow(Option.some("value"))
export const result = Result.getOrThrow(Result.succeed("value"))
export const promise = (get: () => PromiseLike<string>) => Effect.promise(get)
export const literals = Schema.Literals(["red"])
export const records = Schema.Literals(Record.values(Colors))
export const literal = Schema.Literal("red")
export const alias = S.decodeUnknownSync(S.String)
export const aliasPromise = (get: () => PromiseLike<string>) => FX.promise(get)
