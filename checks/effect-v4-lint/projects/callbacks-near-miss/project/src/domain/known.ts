const invoke = (fn: () => number): number => fn()
const stop = (): number => 0
const handlers = { onTrue: stop, onFalse: stop }
const alias = stop
export const walk = (): number => invoke(alias)
export const mention = handlers
