type Step = { next(): number }
export const walk = (): number => alias.next()
const step: Step = { next: (): number => walk() }
const alias = step
