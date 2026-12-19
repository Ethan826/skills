import { Match } from "effect"
type Input = { readonly _tag: "Again" }
export const walk = (input: Input): number =>
  Match.value(input).pipe(Match.tags({ Again: walk }), Match.exhaustive)
