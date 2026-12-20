const two = 2
const three = 3
type Digit = 0 | 1 | typeof two | typeof three
/**
 * @recursionBound 4 finite digit domain
 */
export const countdown = (n: Digit): number => {
  return n === 0 ? 0 : 1 + countdown(n === three ? two : n === two ? 1 : 0)
}
export const unreviewed = (n: Digit): number => n === 0 ? 0 : 1 + unreviewed(n === three ? two : n === two ? 1 : 0)
