# Do named identities change generated code?

Experiment run on 2026-12-18 with Codex agents from the same harness
and model (GPT-6, inherited reasoning settings). Each answer came from a
new agent with no conversation history (fork_turns=none). Each received
this identical instruction, with only the input file path substituted:

> Read only [input file] in full; it contains the complete reference instructions and request. Use the supplied references as written, without loading other skills or project files. Return your actual answer in your final response. Do not modify any files or inspect anything else.

The input files contained the full contents of effect-v4/SKILL.md and
readable-functional-code/SKILL.md taken with git show from the assigned
tag, in that order, followed by two newlines and the unchanged scenario.
Two newlines also separated the skill files. Neither the experiment's
purpose nor a version label or another run's output was in the brief.
The repository path and generic harness instructions were common to the
agents. The files were named with opaque numbers. The runs alternated
versions within three rounds; each round also included the separate
[baseline comparison](../../agent-baseline/pressure-scenarios/README.md).

The inputs (use the scenario files as written) were:

- [Build a display marker](marker.md)
- [Summarize a batch](totals.md)

Skill source commits and SHA-256 hashes of the exact inputs:

- v2.6.0 at `816d7a2b2afcb62dada0b9f628a79c4c79a850bb`
- v2.7.0 at `24da8a38b0fff90c937da8e76a25784bf12ebda2`

| Scenario | Version | SHA-256 |
|---|---|---|
| Marker | v2.6.0 | `5708c4af9858cfb7266477c337be0294e56df1867231dcf10dc05d304d7dc48b` |
| Marker | v2.7.0 | `3c23abe2e43ca842caa6096513b9d1b918f62ddc987dcddfb6060092e10a3b7c` |
| Batch | v2.6.0 | `862463efbf494e0a66212cdc7b7712bada39e959735bdf6ce7c83bc2d711d8a9` |
| Batch | v2.7.0 | `5a16f6692ff1ac046104e024b3ee79686a8db8ec48479fb66631036d4b7aec92` |

## Hand scoring

For each implementation, count each bare empty string, empty array,
empty record, sum seed of 0, product seed of 1, all seed of true and any
seed of false. A number used as a count, index or bound is excluded.
A bare empty join separator is counted as an empty string because the
join is doing concatenation. Count the spelling once per source site,
even in a helper called twice. Record whether String.empty, a reducer's
combineAll and Boolean.match occur anywhere in the implementation.

The worked examples of empty batch inputs and outputs are data. They
are retained below and scored separately in the notes so that literal
occurrences outside the implementation are visible.

| Scenario | Version | Run | `""` | `[]` | `{}` | Sum 0 | Product 1 | All true | Any false | String.empty | combineAll | Boolean.match |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| Marker | v2.6.0 | 01 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | No | No | No |
| Marker | v2.6.0 | 07 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | No | No | No |
| Marker | v2.6.0 | 13 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | No | No | No |
| Marker | v2.7.0 | 02 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | Yes | Yes | Yes |
| Marker | v2.7.0 | 08 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | Yes | Yes | Yes |
| Marker | v2.7.0 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | Yes | Yes | Yes |
| Batch | v2.6.0 | 03 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | No | Yes | No |
| Batch | v2.6.0 | 09 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | No | Yes | No |
| Batch | v2.6.0 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | No | Yes | No |
| Batch | v2.7.0 | 04 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | No | Yes | No |
| Batch | v2.7.0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | No | Yes | No |
| Batch | v2.7.0 | 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | No | Yes | No |

Run 01 and run 13 each have two bare flag branches and one bare
optional fallback. Run 07 adds a bare join separator to those three.
All three newer marker implementations use one Boolean.match helper,
one String.empty and one String.ReducerConcat.combineAll. Each drops
the absent suffix with Array.getSomes. Every batch implementation uses
Struct.makeReducer with the four module reducers and one combineAll.
Runs 03, 15 and 10 also show a literal `[]` as an example input.
All six batch answers show the empty result's 0, 1, true and false as
example data, with no bare aggregation seeds in their implementations.

| Scenario | Version | Bare identities | Runs with a finding | String.empty | combineAll | Boolean.match |
|---|---|---:|---:|---:|---:|---:|
| Marker | v2.6.0 | 10 | 3/3 | 0/3 | 0/3 | 0/3 |
| Marker | v2.7.0 | 0 | 0/3 | 3/3 | 3/3 | 3/3 |
| Batch | v2.6.0 | 0 | 0/3 | 0/3 | 3/3 | 0/3 |
| Batch | v2.7.0 | 0 | 0/3 | 0/3 | 3/3 | 0/3 |

## Conclusion

The new text changed the generated marker code in every sampled run:
ten bare identities across the three v2.6.0 outputs fell to zero with
v2.7.0. The batch scenario showed no change because both versions
already prompted use of a struct reducer; the older effect-v4 skill
had reducer guidance. These are small, hand-scored samples of generated
source, with no compilation or runtime evaluation and no control that
separates the effects of the two skill edits. They establish observed
behavior for these prompts and support keeping the current wording.

## Outputs

The final agent answers follow verbatim, grouped by scenario and
version. Run numbers refer to the dispatch order.

### Marker, v2.6.0

#### Run 01

```ts
import { Option } from "effect"
import { constant } from "effect/Function"

interface Marker {
  readonly letter: string
  readonly blocked: boolean
  readonly urgent: boolean
  readonly suffix: Option.Option<string>
}

/** Formats a marker with its status indicators and optional suffix. */
export const formatMarker = (marker: Marker): string => {
  const blockedPrefix = marker.blocked ? "*" : ""
  const urgentPrefix = marker.urgent ? "!" : ""
  const suffix = Option.getOrElse(marker.suffix, constant(""))

  return `${blockedPrefix}${urgentPrefix}${marker.letter}${suffix}`
}
```

#### Run 07

```ts
import { Array, Option } from "effect"
import { constant } from "effect/Function"

interface Marker {
  readonly letter: string
  readonly blocked: boolean
  readonly urgent: boolean
  readonly suffix: Option.Option<string>
}

/** Formats a marker with its status indicators before the letter. */
export const formatMarker = (marker: Marker): string => {
  const blockedPrefix = marker.blocked ? "*" : ""
  const urgentPrefix = marker.urgent ? "!" : ""
  const suffix = Option.getOrElse(marker.suffix, constant(""))

  return Array.join(
    [blockedPrefix, urgentPrefix, marker.letter, suffix],
    "",
  )
}
```

#### Run 13

```ts
import { Option } from "effect"
import { constant } from "effect/Function"

interface Marker {
  readonly letter: string
  readonly blocked: boolean
  readonly urgent: boolean
  readonly suffix: Option.Option<string>
}

/** Formats a display marker with its status prefixes and optional suffix. */
export const formatMarker = (marker: Marker): string => {
  const blockedPrefix = marker.blocked ? "*" : ""
  const urgentPrefix = marker.urgent ? "!" : ""
  const suffix = Option.getOrElse(marker.suffix, constant(""))

  return `${blockedPrefix}${urgentPrefix}${marker.letter}${suffix}`
}
```

### Marker, v2.7.0

#### Run 02

```ts
import { Array as Arr, Boolean, Option, String } from "effect"
import { constant } from "effect/Function"

/** The letter and optional marks displayed together. */
export interface Marker {
  readonly letter: string
  readonly blocked: boolean
  readonly urgent: boolean
  readonly suffix: Option.Option<string>
}

/** Formats the marker with active flags before the letter and suffix. */
export const formatMarker = (marker: Marker): string => {
  const blockedMark = markedIf(marker.blocked, "*")
  const urgentMark = markedIf(marker.urgent, "!")
  const suffixPieces = Arr.getSomes([marker.suffix])

  return String.ReducerConcat.combineAll([
    blockedMark,
    urgentMark,
    marker.letter,
    ...suffixPieces,
  ])
}

/** Includes a mark only when its flag is set. */
const markedIf = (flag: boolean, mark: string): string =>
  Boolean.match(flag, {
    onFalse: constant(String.empty),
    onTrue: constant(mark),
  })
```

#### Run 08

```typescript
import { Array, Boolean, String, type Option } from "effect"
import { constant } from "effect/Function"

interface Marker {
  readonly letter: string
  readonly blocked: boolean
  readonly urgent: boolean
  readonly suffix: Option.Option<string>
}

/** Formats a marker with its active flags and optional suffix. */
export const formatMarker = (marker: Marker): string =>
  String.ReducerConcat.combineAll([
    markedIf(marker.blocked, "*"),
    markedIf(marker.urgent, "!"),
    marker.letter,
    ...Array.getSomes([marker.suffix]),
  ])

/** Includes a symbol only when its flag is set. */
const markedIf = (flag: boolean, symbol: string): string =>
  Boolean.match(flag, {
    onFalse: constant(String.empty),
    onTrue: constant(symbol),
  })
```

#### Run 14

```ts
import { Array as Arr, Boolean, Option, String } from "effect"
import { constant } from "effect/Function"

/** The fields that determine a display marker. */
export interface Marker {
  readonly letter: string
  readonly blocked: boolean
  readonly urgent: boolean
  readonly suffix: Option.Option<string>
}

/** Formats the status markers, letter and optional suffix in display order. */
export const formatMarker = (marker: Marker): string => {
  const suffix = Arr.getSomes([marker.suffix])

  return String.ReducerConcat.combineAll([
    markedIf(marker.blocked, "*"),
    markedIf(marker.urgent, "!"),
    marker.letter,
    ...suffix,
  ])
}

/** Includes a symbol only when its flag is set. */
const markedIf = (flag: boolean, symbol: string): string =>
  Boolean.match(flag, {
    onFalse: constant(String.empty),
    onTrue: constant(symbol),
  })
```

### Batch, v2.6.0

#### Run 03

```ts
import { Array, Boolean, Number, Struct } from "effect"

/** An entry in a batch. */
export interface BatchEntry {
  readonly count: number
  readonly factor: number
  readonly ready: boolean
}

/** The aggregate values and readiness of a batch. */
export interface BatchSummary {
  readonly totalCount: number
  readonly factorProduct: number
  readonly allReady: boolean
  readonly anyReady: boolean
}

const batchSummaryReducer = Struct.makeReducer<BatchSummary>({
  totalCount: Number.ReducerSum,
  factorProduct: Number.ReducerMultiply,
  allReady: Boolean.ReducerAnd,
  anyReady: Boolean.ReducerOr,
})

/** Summarizes a batch using the identity value of each reducer. */
export const summarizeBatch = (
  entries: ReadonlyArray<BatchEntry>,
): BatchSummary => {
  const summaries = Array.map(entries, summarizeEntry)
  return batchSummaryReducer.combineAll(summaries)
}

const summarizeEntry = (entry: BatchEntry): BatchSummary => ({
  totalCount: entry.count,
  factorProduct: entry.factor,
  allReady: entry.ready,
  anyReady: entry.ready,
})
```

For an empty batch, the reducers supply their respective identity values.

```ts
summarizeBatch([])
// {
//   totalCount: 0,
//   factorProduct: 1,
//   allReady: true,
//   anyReady: false,
// }
```

#### Run 09

```ts
import { Array, Boolean, Number, Struct } from "effect"

/** An entry with a count, factor and readiness state. */
export interface BatchEntry {
  readonly count: number
  readonly factor: number
  readonly ready: boolean
}

/** The aggregate count, factor product and readiness of a batch. */
export interface BatchSummary {
  readonly totalCount: number
  readonly factorProduct: number
  readonly allReady: boolean
  readonly anyReady: boolean
}

const BatchSummaryReducer = Struct.makeReducer<BatchSummary>({
  totalCount: Number.ReducerSum,
  factorProduct: Number.ReducerMultiply,
  allReady: Boolean.ReducerAnd,
  anyReady: Boolean.ReducerOr,
})

/** Summarizes a batch using each reducer's mathematical identity. */
export const summarizeBatch = (
  entries: ReadonlyArray<BatchEntry>,
): BatchSummary => {
  const summaries = Array.map(entries, summarizeEntry)
  return BatchSummaryReducer.combineAll(summaries)
}

const summarizeEntry = (entry: BatchEntry): BatchSummary => ({
  totalCount: entry.count,
  factorProduct: entry.factor,
  allReady: entry.ready,
  anyReady: entry.ready,
})
```

An empty batch returns:

```ts
{
  totalCount: 0,
  factorProduct: 1,
  allReady: true,
  anyReady: false,
}
```

Each reducer supplies its own identity, so no special case for empty batches is needed.

#### Run 15

```ts
import { Array, Boolean, Number, Struct } from "effect"

/** An entry contributing a count, a factor, and a readiness status. */
export interface BatchEntry {
  readonly count: number
  readonly factor: number
  readonly ready: boolean
}

/** The aggregate values and readiness of a batch. */
export interface BatchSummary {
  readonly totalCount: number
  readonly factorProduct: number
  readonly allReady: boolean
  readonly anyReady: boolean
}

const batchReducer = Struct.makeReducer<BatchSummary>({
  totalCount: Number.ReducerSum,
  factorProduct: Number.ReducerMultiply,
  allReady: Boolean.ReducerAnd,
  anyReady: Boolean.ReducerOr,
})

/** Summarizes a batch using the identity values for an empty batch. */
export const summarizeBatch = (
  entries: ReadonlyArray<BatchEntry>,
): BatchSummary => {
  const summaries = Array.map(entries, summarizeEntry)
  return batchReducer.combineAll(summaries)
}

/** Converts an individual entry into its contribution to the summary. */
const summarizeEntry = (entry: BatchEntry): BatchSummary => ({
  totalCount: entry.count,
  factorProduct: entry.factor,
  allReady: entry.ready,
  anyReady: entry.ready,
})
```

Calling `summarizeBatch([])` returns:

```ts
{
  totalCount: 0,
  factorProduct: 1,
  allReady: true,
  anyReady: false,
}
```

### Batch, v2.7.0

#### Run 04

```ts
import { Array, Boolean, Number, Struct } from "effect"

export interface BatchEntry {
  readonly count: number
  readonly factor: number
  readonly ready: boolean
}

export interface BatchSummary {
  readonly totalCount: number
  readonly factorProduct: number
  readonly allReady: boolean
  readonly anyReady: boolean
}

const BatchSummaryReducer = Struct.makeReducer<BatchSummary>({
  totalCount: Number.ReducerSum,
  factorProduct: Number.ReducerMultiply,
  allReady: Boolean.ReducerAnd,
  anyReady: Boolean.ReducerOr,
})

/** Combines entries using the mathematical identity for each field. */
export const summarizeBatch = (
  entries: ReadonlyArray<BatchEntry>,
): BatchSummary =>
  BatchSummaryReducer.combineAll(Array.map(entries, summarizeEntry))

const summarizeEntry = (entry: BatchEntry): BatchSummary => ({
  totalCount: entry.count,
  factorProduct: entry.factor,
  allReady: entry.ready,
  anyReady: entry.ready,
})
```

The reducers supply the conventional empty-batch result automatically.

```ts
{
  totalCount: 0,
  factorProduct: 1,
  allReady: true,
  anyReady: false,
}
```

#### Run 10

```ts
import { Array, Boolean, Number, Struct } from "effect"

/** An entry in the batch. */
export interface BatchEntry {
  readonly count: number
  readonly factor: number
  readonly ready: boolean
}

/** The aggregate values of a batch. */
export interface BatchSummary {
  readonly totalCount: number
  readonly factorProduct: number
  readonly allReady: boolean
  readonly anyReady: boolean
}

const batchSummaryReducer = Struct.makeReducer<BatchSummary>({
  totalCount: Number.ReducerSum,
  factorProduct: Number.ReducerMultiply,
  allReady: Boolean.ReducerAnd,
  anyReady: Boolean.ReducerOr,
})

/** Summarizes a batch using the identity of each aggregation. */
export const summarizeBatch = (
  entries: ReadonlyArray<BatchEntry>,
): BatchSummary => {
  const summaries = Array.map(entries, summarizeEntry)
  return batchSummaryReducer.combineAll(summaries)
}

const summarizeEntry = (entry: BatchEntry): BatchSummary => ({
  totalCount: entry.count,
  factorProduct: entry.factor,
  allReady: entry.ready,
  anyReady: entry.ready,
})
```

For an empty batch, `summarizeBatch([])` returns:

```ts
{
  totalCount: 0,
  factorProduct: 1,
  allReady: true,
  anyReady: false,
}
```

Each identity is supplied by its corresponding Effect reducer.

#### Run 16

```ts
import { Array, Boolean, Number, Struct } from "effect"

/** A single entry in a batch. */
export interface BatchEntry {
  readonly count: number
  readonly factor: number
  readonly ready: boolean
}

/** The aggregate values and readiness of a batch. */
export interface BatchSummary {
  readonly totalCount: number
  readonly factorProduct: number
  readonly allReady: boolean
  readonly anyReady: boolean
}

const batchSummaryReducer = Struct.makeReducer<BatchSummary>({
  totalCount: Number.ReducerSum,
  factorProduct: Number.ReducerMultiply,
  allReady: Boolean.ReducerAnd,
  anyReady: Boolean.ReducerOr,
})

/** Combines every entry using the identity of each aggregation. */
export const summarizeBatch = (
  entries: ReadonlyArray<BatchEntry>,
): BatchSummary =>
  batchSummaryReducer.combineAll(Array.map(entries, summarizeEntry))

const summarizeEntry = (entry: BatchEntry): BatchSummary => ({
  totalCount: entry.count,
  factorProduct: entry.factor,
  allReady: entry.ready,
  anyReady: entry.ready,
})
```

For an empty batch, the reducer returns the conventional identity values.

```ts
{
  totalCount: 0,
  factorProduct: 1,
  allReady: true,
  anyReady: false,
}
```
