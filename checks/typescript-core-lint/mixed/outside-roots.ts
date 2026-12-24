import type { Effect } from "effect"

export const run = async (task: Effect.Effect<number>, value: Promise<number>) => ({
  task,
  value: await value,
})
