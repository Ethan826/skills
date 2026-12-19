import { Boolean } from "effect"
const stop = (): number => 0
export const walk = (): number =>
  Boolean.match(true, { onFalse: stop, onTrue: walk })
