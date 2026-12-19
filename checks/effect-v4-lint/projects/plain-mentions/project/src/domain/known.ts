export const walk = (): number => 0
export const alias = walk
export type Walk = typeof walk
export const label = "walk()"
// walk()
export const same = (): boolean => alias === walk
export const mention = (): typeof walk => walk
