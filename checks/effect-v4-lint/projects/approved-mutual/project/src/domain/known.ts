const two = 2
const three = 3
type Digit = 0 | 1 | typeof two | typeof three
/**
 * @recursionBound 4 finite digit domain
 */
export const left = (n: Digit): number => {
  return n === 0 ? 0 : 1 + right(n === three ? two : n === two ? 1 : 0)
}
/**
 * @recursionBound 4 finite digit domain
 */
export const right = (n: Digit): number => {
  return n === 0 ? 0 : 1 + left(n === three ? two : n === two ? 1 : 0)
}
