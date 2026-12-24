import { Layer } from "effect"

export const runPromise = (input: number): number => input
export const own = runPromise(1)
export const layer = Layer.launch(Layer.empty)
export const localProcess = (process: { readonly exit: (code: number) => void }): void => {
  process.exit(0)
}
