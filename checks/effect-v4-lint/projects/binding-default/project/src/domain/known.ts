export const walk: (input: { readonly value?: number }) => number = ({ value = walk({}) }): number => value
