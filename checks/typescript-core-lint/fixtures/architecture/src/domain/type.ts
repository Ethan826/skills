import type { Value } from "../runtime/value.ts"
import type { Value as Local } from "./value.ts"

export type Values = readonly [Value, Local]
