type Step = { next(): number }
export const walk = (): number => alias.next()
const step: Step = { next: (): number => 0 }
const alias = step
