// The control lines of controls/must-fail.ts without their @ts-expect-error
// directives. run.sh compiles this file alone and requires tsc to report
// exactly the errors listed under mustFailAt in expected.json (line:code),
// so the must-fail check cannot pass by reporting nothing.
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

Effect.catchAll
Effect.either
Context.Tag
Option.fromNullable
Schema.decode(User)(input)

export const yieldsOption = Effect.gen(function* () {
  const value: number = yield* Option.some(1)
  return value
})

const Channels = { Email: "email", Sms: "sms" } as const
const ChannelFlags = Schema.Record(Schema.Literals(Record.values(Channels)), Schema.Boolean)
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

export const repeaters = counts.map(String.repeat)
export const excluded = fs.glob("**/*.ts", { exclude: ["dist/**"] })
export const dotted = fs.glob("**/*.ts", { dot: true })
export const byName = cookies.cookies["session"]
export const stdioLayer: Layer.Layer<RpcServer.Protocol, never, RpcSerialization.RpcSerialization | Stdio.Stdio> = RpcServer.layerProtocolStdio
export const stdioProtocol = Effect.gen(function* () { return yield* RpcServer.makeProtocolStdio })
export const limited: HttpClient.HttpClient.With<RateLimiter.RateLimiterError> = HttpClient.withRateLimiter(client, limits)
export const stats: Pool.Stats = { idle: 0, used: 0, pending: 0, min: 0, max: 0 }
export const handlerContext: Toolkit.HandlerContext<Tool.Any> = { preliminary: () => Effect.void }
export const handle = ChildProcessSpawner.makeHandle(withoutExitStatus)
export const reasons: { readonly [Tag in PlatformError.SystemErrorTag]: string } = { AlreadyExists: "", BadResource: "", Busy: "", InvalidData: "", NotFound: "", PermissionDenied: "", TimedOut: "", UnexpectedEof: "", Unknown: "", WouldBlock: "", WriteZero: "" }
export type SharedOwner = Component.SharedOwner<{ readonly provider: 1 }>
export type SharedOwnerName = Component.Shared.Owner

export {}
