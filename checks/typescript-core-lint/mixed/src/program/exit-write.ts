declare const program: () => PromiseLike<number>
const box = { exitCode: 0 }

export const main = async (): Promise<void> => {
  process.exitCode = await program()
  box.exitCode = 1
  process.title = "demo"
}

await main()

export const other = (): void => { process.exitCode = 1 }
