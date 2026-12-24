declare const program: () => PromiseLike<number>

export const main = async (): Promise<void> => {
  process.exitCode = await program()
}

await main()
