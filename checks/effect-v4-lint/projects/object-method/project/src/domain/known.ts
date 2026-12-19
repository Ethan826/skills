const invoke = (handlers: { next: () => number }): number => handlers.next()
export const walk = (): number => invoke({ next() { return walk() } })
