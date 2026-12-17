// Runtime check for the skill's "Closed vocabularies" claims about what
// derives from a Schema.Enum. memberOrder is the skill's example, copied.
import { Array, Option, Order, Record as Rec, Schema } from "effect"

const results: globalThis.Array<boolean> = []
const claim = (name: string, ok: boolean) => {
  console.log(`${ok ? "holds" : "FAILS"}: ${name}`)
  results.push(ok)
}

/** Orders the members of a vocabulary as its definition lists them. */
export const memberOrder = <Members extends Readonly<Record<string, string>>>(
  vocabulary: { readonly enums: Members },
): Order.Order<Members[keyof Members]> => {
  const members: ReadonlyArray<string> = Rec.values(vocabulary.enums)
  const positionOf = (value: string) =>
    Option.getOrElse(
      Array.findFirstIndex(members, (member) => member === value),
      () => Array.length(members),
    )
  return Order.mapInput(Order.Number, positionOf)
}

const Priority = Schema.Enum({ Urgent: "urgent", Low: "low", Normal: "normal" })
const sorted = Array.sort(["normal", "low", "urgent"] as const, memberOrder(Priority))
claim("memberOrder sorts by the order the members are written, not by spelling",
  sorted.join() === "urgent,low,normal")

const Wider = Schema.Enum({ None: "none", ...Priority.enums })
claim("a Schema.Enum that spreads another's enums decodes both, and rejects the rest",
  Schema.is(Wider)("none") && Schema.is(Wider)("low") && !Schema.is(Wider)("Low")
    && !Schema.is(Priority)("none"))

claim("Schema.toFormatter prints a string member in quotes",
  Schema.toFormatter(Priority)(Priority.enums.Low) === "\"low\"")

const ok = results.every((held) => held)
console.log(ok ? "CLAIM HOLDS" : "CLAIM FAILS")
if (!ok) process.exit(1)
