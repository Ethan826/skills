import type { Result as Checked } from "effect"
declare const checkText: (text: string) => Checked.Result<string, "invalid">
