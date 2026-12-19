const invoke = (handler: { readonly walk: () => number }): number => handler.walk()
export const walk = (): number => invoke({ walk })
