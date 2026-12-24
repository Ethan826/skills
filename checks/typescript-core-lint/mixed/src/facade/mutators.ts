export class Stamp<T> extends Date {
  declare readonly label: { readonly primary: T; readonly secondary: T }
}

export interface GenericMap<Key extends object> extends WeakMap<Key, number> {
  readonly label: Key
}

export const stamp = (receiver: Stamp<string>) => receiver.setTime(0)
export const weak = (receiver: GenericMap<object>, key: object) => receiver.set(key, 1)
