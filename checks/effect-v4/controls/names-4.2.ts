// The 4.2.1 forms of the type-level rows in the skill's "Names that changed
// from 4.1.4 to 4.2.1" table, compiled against the pinned effect. The old
// forms are in mustfail-raw/must-fail.ts; runtime/names-4.2.ts runs the
// behavior rows.
import { Effect, FileSystem, Layer, PathFilter, Pool, Result, Stdio, String } from "effect"
import type { PlatformError } from "effect"
import type { Tool, Toolkit } from "effect/ai"
import { EncodingError, Yaml } from "effect/encoding"
import { Cookies, HttpClient, HttpClientError } from "effect/http"
import type { RateLimiter } from "effect/persistence"
import { ChildProcessSpawner } from "effect/process"
import { RpcSerialization, RpcServer } from "effect/rpc"
import type { Component } from "effect/ui"

/** True only when A and B are the same type. */
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false
const same = <A, B>(proof: Equals<A, B>) => proof

declare const counts: ReadonlyArray<number>
declare const fs: FileSystem.FileSystem
declare const cookies: Cookies.Cookies
declare const client: HttpClient.HttpClient.With<never>
declare const limiter: RateLimiter.RateLimiter
declare const handleFields: Parameters<typeof ChildProcessSpawner.makeHandle>[0]

// String helpers are dual: the data-first call returns a string, and a
// callback wraps the data-last form in a unary function.
export const repeated: string = String.repeat("ab", 2)
export const repeaters: ReadonlyArray<(self: string) => string> = counts.map((n) => String.repeat(n))

// Yaml.parse returns a Result that fails with an EncodingError.
export const parsed: Result.Result<unknown, EncodingError.EncodingError> = Yaml.parse("port: 8080")

// Cookies.cookies is an array; Cookies.get and Cookies.getValue read by name.
export const cookieList: ReadonlyArray<Cookies.Cookie> = cookies.cookies
export const sessionCookie = Cookies.get(cookies, "session")
export const sessionValue = Cookies.getValue(cookies, "session")

// FileSystem.glob takes a PathFilter.Input: a pattern, a list with `!`
// exclusions, or a filter, which is where `dot` now goes.
export const sources = fs.glob(["src/**/*.ts", "!**/*.test.ts"], { root: "." })
export const dotted = fs.glob(PathFilter.select(["**/*.ts"], { dot: true }))

// The stdio protocol constructors are functions.
export const stdioLayer: Layer.Layer<RpcServer.Protocol, never, RpcSerialization.RpcSerialization | Stdio.Stdio> =
  RpcServer.layerProtocolStdio()
export const stdioProtocol = Effect.gen(function* () {
  return yield* RpcServer.makeProtocolStdio()
})

// withRateLimiter without failsWith adds HttpClientError to the error type;
// failsWith: "RateLimiterError" leaves only RateLimiterError.
const limits = { limiter, window: "1 second", limit: 1, key: "check" } as const
const plainLimited = HttpClient.withRateLimiter(client, limits)
const rateLimitedOnly = HttpClient.withRateLimiter(client, { ...limits, failsWith: "RateLimiterError" })
export const plainError = same<
  typeof plainLimited,
  HttpClient.HttpClient.With<HttpClientError.HttpClientError | RateLimiter.RateLimiterError>
>(true)
export const rateLimitedError = same<typeof rateLimitedOnly, HttpClient.HttpClient.With<RateLimiter.RateLimiterError>>(true)

// New required fields. An object literal names each one, so a field that
// did not exist would be an excess property.
export const stats: Pool.Stats = { idle: 0, used: 0, acquiring: 0, pending: 0, min: 0, max: 0 }
export const handlerContext: Toolkit.HandlerContext<Tool.Any> = {
  preliminary: () => Effect.void,
  modelOutput: () => Effect.void,
}
export const handle = ChildProcessSpawner.makeHandle({ ...handleFields, exitStatus: handleFields.exitStatus })

// An exhaustive record over SystemErrorTag names DirectoryNotEmpty.
export const reasons: Record<PlatformError.SystemErrorTag, string> = {
  AlreadyExists: "", BadResource: "", Busy: "", DirectoryNotEmpty: "", InvalidData: "", NotFound: "",
  PermissionDenied: "", TimedOut: "", UnexpectedEof: "", Unknown: "", WouldBlock: "", WriteZero: "",
}

// Component.SharedOwner and Component.Shared.Owner are now *Provider.
export const sharedProvider = same<Component.SharedProvider<{ readonly provider: 1 }>, 1>(true)
export type SharedProviderName = Component.Shared.Provider
