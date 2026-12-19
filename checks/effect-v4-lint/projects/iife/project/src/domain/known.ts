export const outer = (): number => (() => outer())()
