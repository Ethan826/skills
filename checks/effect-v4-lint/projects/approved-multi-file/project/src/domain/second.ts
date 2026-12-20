import { three, two } from "./types.js"
import type { Digit } from "./types.js"
/**
 * @recursionBound 4 finite digit domain
 */
export const second = (n: Digit): number => {
  return n === 0 ? 0 : 1 + second(n === three ? two : n === two ? 1 : 0)
}
