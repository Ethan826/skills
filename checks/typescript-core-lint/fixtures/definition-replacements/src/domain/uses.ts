import { empty, emptyArray, head, isEmpty } from "./definition.ts"
import type { Option } from "./definition.ts"

export const text: string = empty
export const items: ReadonlyArray<string> = emptyArray()
export const first: Option<string> = head(items)
export const vacant: boolean = isEmpty(items)
export const joined = (values: ReadonlyArray<string>): string => values.join(empty)
