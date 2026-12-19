export const walk = (): number => walk.call(undefined)
export const apply = (): number => walk.apply(undefined)
export const bound = walk.bind(undefined)
