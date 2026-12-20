// Runtime checks on large inputs with nonreentrant callbacks.
import { Array, Iterable, Option } from "effect"

const results: globalThis.Array<boolean> = []
const claim = (name: string, ok: boolean) => {
  console.log(`${ok ? "holds" : "FAILS"}: ${name}`)
  results.push(ok)
}

const size = 100_000
let arraySteps = 0
const values = Array.unfold(0, (index) => {
  arraySteps++
  return index < size ? Option.some([index, index + 1] as const) : Option.none()
})
claim("Array.unfold builds the complete sequence with one terminal step",
  values.length === 100_000 && values[0] === 0 && values[size - 1] === 99_999
    && values.every((value, index) => value === index)
    && arraySteps === 100_001)

// The polynomial hash is order-sensitive. Each intermediate integer is
// below 31 * 1_000_000_007 + size, within the safe integer range.
const hashStep = (hash: number, value: number) =>
  (hash * 31 + value) % 1_000_000_007
let leftCalls = 0
const left = Array.reduce(values, 0, (hash, value) => {
  leftCalls++
  return hashStep(hash, value)
})
let rightCalls = 0
const right = Array.reduceRight(values, 0, (hash, value) => {
  rightCalls++
  return hashStep(hash, value)
})
claim("Array.reduce folds the sequence in left-to-right order",
  left === 282_060_600 && left !== right && leftCalls === 100_000)
claim("Array.reduceRight folds the sequence in right-to-left order",
  right === 50_098_119 && left !== right && rightCalls === 100_000)

let iterableSteps = 0
const iterator = Iterable.unfold(0, (index) => {
  iterableSteps++
  return index < size ? Option.some([index, index + 1] as const) : Option.none()
})[Symbol.iterator]()
let iterableCount = 0
let last: number | undefined
let inOrder = true
let exhausted = false
while (!exhausted) {
  const next = iterator.next()
  if (next.done) {
    exhausted = true
  } else {
    inOrder = inOrder && next.value === iterableCount
    last = next.value
    iterableCount++
  }
}
const stepsAtExhaustion = iterableSteps
const afterExhaustion = iterator.next()
claim("Iterable.unfold yields the complete sequence and stays exhausted",
  iterableCount === 100_000 && last === 99_999 && inOrder
    && exhausted && stepsAtExhaustion === 100_001
    && afterExhaustion.done === true && iterableSteps === stepsAtExhaustion)

const ok = results.every((held) => held)
console.log(ok ? "CLAIM HOLDS" : "CLAIM FAILS")
if (!ok) process.exit(1)
