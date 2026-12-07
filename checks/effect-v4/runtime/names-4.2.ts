// Runtime check for the behavior rows of the skill's "Names that changed from
// 4.1.4 to 4.2.1" table. Prints "holds: <claim>" or "FAILS: <claim>" for each,
// then CLAIM HOLDS only if every claim held. run.sh runs it with TZ set to a
// zone with a nonzero UTC offset, so the DateTime claim can tell local time
// from UTC.
import { ConfigProvider, DateTime, Effect, Option, Result, Schema, String } from "effect"
import { Yaml } from "effect/encoding"
import { Cookies } from "effect/http"

const results: Array<boolean> = []
const claim = (name: string, ok: boolean) => {
  console.log(`${ok ? "holds" : "FAILS"}: ${name}`)
  results.push(ok)
}

// String helpers are dual: a call with the string first runs at once.
claim("String.repeat, startsWith, replace and padStart run at once when called string first",
  String.repeat("ab", 2) === "abab"
    && String.startsWith("hello", "he") === true
    && String.replace("aXb", "X", "-") === "a-b"
    && String.padStart("7", 3, "0") === "007")

// Wrapped in a unary function, the data-last form still returns a function.
const repeaters = [1, 2].map((n) => String.repeat(n))
claim("a unary wrapper around String.repeat returns the data-last function",
  repeaters.map((repeatTimes) => repeatTimes("x")).join(",") === "x,xx")

// Yaml.parse returns a Result and fails with an EncodingError.
const good = Yaml.parse("port: 8080")
const bad = Yaml.parse("port: [8080")
claim("Yaml.parse returns a Result, failing with an EncodingError on bad input",
  Result.isResult(good) && Result.isSuccess(good)
    && JSON.stringify(good.success) === JSON.stringify({ port: 8080 })
    && Result.isFailure(bad) && bad.failure._tag === "EncodingError")

// YAML 1.2 core scalars: yes and on stay text, 017 is decimal, quoting keeps text.
const scalars = Yaml.parse("a: yes\nb: on\nc: 017\nd: 1.10\ne: \"1.10\"")
claim("Yaml.parse resolves scalars by YAML 1.2 core rules, and quoting keeps text",
  Result.isSuccess(scalars)
    && JSON.stringify(scalars.success) === JSON.stringify({ a: "yes", b: "on", c: 17, d: 1.1, e: "1.10" }))

// A Result.Success serializes its value under `success`.
const serialized: unknown = JSON.parse(JSON.stringify(Result.succeed(1)))
claim("JSON.stringify of a Result.Success puts the value under success",
  JSON.stringify(serialized) === JSON.stringify({ _id: "Result", _tag: "Success", success: 1 }))

// ConfigProvider.fromEnv reads the environment at the first lookup;
// fromEnvRecord over a copy is a snapshot.
const variable = "EFFECT_V4_CHECK_LATE_VARIABLE"
delete process.env[variable]
const lazy = ConfigProvider.fromEnv()
const snapshot = ConfigProvider.fromEnvRecord({ ...process.env })
process.env[variable] = "late"
const lookup = (provider: ConfigProvider.ConfigProvider) => Effect.runSync(provider.load([variable]))
claim("ConfigProvider.fromEnv() sees a variable set after it was created",
  JSON.stringify(lookup(lazy)) === JSON.stringify({ _tag: "Value", value: "late" }))
claim("ConfigProvider.fromEnvRecord({ ...process.env }) does not",
  lookup(snapshot) === undefined)

// DateTime.make reads a zoneless string as UTC. The local reading differs
// only when the process runs outside UTC, which the claim also requires.
const zoneless = DateTime.make("2024-1-15").pipe(Option.map(DateTime.toEpochMillis))
claim("DateTime.make reads a zoneless string as UTC (process time zone is not UTC)",
  new Date(2024, 0, 15).getTime() !== Date.UTC(2024, 0, 15)
    && Option.getOrUndefined(zoneless) === Date.UTC(2024, 0, 15))

// Schema.NumberFromString encodes -0 as "-0".
claim("Schema.NumberFromString encodes -0 as \"-0\"",
  Schema.encodeSync(Schema.NumberFromString)(-0) === "-0")

// Cookies.cookies is an array; Cookies.getValue reads by name.
const cookies = Cookies.fromSetCookie(["session=abc", "theme=dark"])
claim("Cookies.cookies is an array, and Cookies.getValue reads a cookie by name",
  Array.isArray(cookies.cookies) && cookies.cookies.length === 2
    && Option.getOrUndefined(Cookies.getValue(cookies, "session")) === "abc")

const ok = results.every((held) => held)
console.log(ok ? "CLAIM HOLDS" : "CLAIM FAILS")
if (!ok) process.exit(1)
