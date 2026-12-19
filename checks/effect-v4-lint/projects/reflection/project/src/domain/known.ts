const stop = (): number => 0
export const reflect = (): number => Reflect.apply(stop, undefined, [])
