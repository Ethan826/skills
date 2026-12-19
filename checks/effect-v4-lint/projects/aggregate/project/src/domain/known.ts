const invoke = (handlers: { readonly next: () => number }): number => handlers.next()
export const walk = (): number => invoke(handlers)
const handlers = { next: walk }
