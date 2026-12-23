import type { Result as Checked } from "effect"
interface Name {
  readonly text: string
}
declare const checkName: (text: string) => Checked.Result<Name, "invalid">
declare const textOf: (name: Name) => string
declare const shareFault: (reason: "invalid") => { readonly reason: "invalid" }
