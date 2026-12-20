import { three, two } from "./types.js"
import type { Digit } from "./types.js"
/**
 * @recursionBound 4 finite digit domain
 */
export const countdown = (n: Digit): number => {
  return n === 0 ? 0 : 1 + countdown(n === three ? two : n === two ? 1 : 0)
}
