// Controls: each line marked @ts-expect-error must fail to compile, or tsc
// reports an unused directive. This shows the check is not vacuous and backs
// the skill's claims about v3 names and about the 4.1.4 forms that 4.2.1
// no longer accepts.
import { Context, Effect, FileSystem, Layer, Option, Pool, Record, Schema, Stdio, String } from "effect"
import type { PlatformError } from "effect"
import type { Tool, Toolkit } from "effect/ai"
import { Cookies, HttpClient } from "effect/http"
import type { RateLimiter } from "effect/persistence"
import { ChildProcessSpawner } from "effect/process"
import { RpcSerialization, RpcServer } from "effect/rpc"
import type { Component } from "effect/ui"

const User = Schema.Struct({ name: Schema.String })
declare const input: unknown

// @ts-expect-error  v3 name, gone in v4
Effect.catchAll
// @ts-expect-error  v3 name, gone in v4
Effect.either
// @ts-expect-error  v3 name, gone in v4
Context.Tag
// @ts-expect-error  v3 name, gone in v4
Option.fromNullable
// @ts-expect-error  Schema.decode exists in v4 but does not run a decoder
Schema.decode(User)(input)

// @ts-expect-error  Option is not yieldable inside Effect.gen in v4 (reported at the call)
export const yieldsOption = Effect.gen(function* () {
  const value: number = yield* Option.some(1)
  return value
})

const Channels = { Email: "email", Sms: "sms" } as const
const ChannelFlags = Schema.Record(Schema.Literals(Record.values(Channels)), Schema.Boolean)
// @ts-expect-error  a Schema.Record keyed by a vocabulary needs every member
export const missingMember: typeof ChannelFlags.Type = { [Channels.Email]: true }

// The 4.1.4 forms that the skill's "Names that changed from 4.1.4 to 4.2.1"
// table says no longer compile. controls/names-4.2.ts has the 4.2.1 forms.
declare const counts: ReadonlyArray<number>
declare const fs: FileSystem.FileSystem
declare const cookies: Cookies.Cookies
declare const client: HttpClient.HttpClient.With<never>
declare const limiter: RateLimiter.RateLimiter
declare const withoutExitStatus: Omit<Parameters<typeof ChildProcessSpawner.makeHandle>[0], "exitStatus">
const limits = { limiter, window: "1 second", limit: 1, key: "check" } as const

// @ts-expect-error  String.repeat is dual, so it is not a callback that returns a function
export const repeaters = counts.map(String.repeat)
// @ts-expect-error  FileSystem.glob has no exclude option; write a "!" pattern
export const excluded = fs.glob("**/*.ts", { exclude: ["dist/**"] })
// @ts-expect-error  FileSystem.glob has no dot option; use PathFilter.select
export const dotted = fs.glob("**/*.ts", { dot: true })
// @ts-expect-error  Cookies.cookies is an array, not a record keyed by name
export const byName = cookies.cookies["session"]
// @ts-expect-error  RpcServer.layerProtocolStdio is a function
export const stdioLayer: Layer.Layer<RpcServer.Protocol, never, RpcSerialization.RpcSerialization | Stdio.Stdio> = RpcServer.layerProtocolStdio
// @ts-expect-error  RpcServer.makeProtocolStdio is a function
export const stdioProtocol = Effect.gen(function* () { return yield* RpcServer.makeProtocolStdio })
// @ts-expect-error  without failsWith, withRateLimiter's error type has HttpClientError
export const limited: HttpClient.HttpClient.With<RateLimiter.RateLimiterError> = HttpClient.withRateLimiter(client, limits)
// @ts-expect-error  Pool.Stats requires acquiring
export const stats: Pool.Stats = { idle: 0, used: 0, pending: 0, min: 0, max: 0 }
// @ts-expect-error  Toolkit.HandlerContext requires modelOutput
export const handlerContext: Toolkit.HandlerContext<Tool.Any> = { preliminary: () => Effect.void }
// @ts-expect-error  ChildProcessSpawner.makeHandle requires exitStatus
export const handle = ChildProcessSpawner.makeHandle(withoutExitStatus)
// @ts-expect-error  an exhaustive SystemErrorTag handler needs DirectoryNotEmpty
export const reasons: { readonly [Tag in PlatformError.SystemErrorTag]: string } = { AlreadyExists: "", BadResource: "", Busy: "", InvalidData: "", NotFound: "", PermissionDenied: "", TimedOut: "", UnexpectedEof: "", Unknown: "", WouldBlock: "", WriteZero: "" }
// @ts-expect-error  renamed to Component.SharedProvider
export type SharedOwner = Component.SharedOwner<{ readonly provider: 1 }>
// @ts-expect-error  renamed to Component.Shared.Provider
export type SharedOwnerName = Component.Shared.Owner

export {}
