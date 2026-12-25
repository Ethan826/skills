import { exit } from "./own-exit.ts"

export const result = exit(0)
export const useProcess = (process: { exit: (value: number) => number }) => process.exit(0)
