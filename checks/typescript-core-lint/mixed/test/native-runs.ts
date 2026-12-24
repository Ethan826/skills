import system from "node:process"

export const pending = new Promise<number>((resolve) => { resolve(1) })
export const resolved = Promise.resolve(1)
export type Pending = Promise<number>
export const awaited = await pending
export const task = async (value: PromiseLike<number>) => value
export const iterate = async (values: AsyncIterable<number>): Promise<void> => {
  for await (const value of values) {
    process.exitCode = value
  }
}
export const exit = () => process.exit(0)
export const exitImported = () => system.exit(0)
export const code = (): void => { process.exitCode = 1 }
export const codeImported = (): void => { system.exitCode = 1 }
const box = { exitCode: 0 }
export const ordinaryWrite = (): void => { box.exitCode = 1 }
export const title = (): void => { process.title = "demo" }
