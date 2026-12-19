const invoke = (handlers: readonly [() => number, () => number]): number => handlers[0]()
export const walk = (): number => invoke(handlers)
const handlers = [walk, walk] as const
