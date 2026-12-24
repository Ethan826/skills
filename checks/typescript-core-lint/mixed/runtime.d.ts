interface FixtureProcess {
  exit(code: number): never
  exitCode: number
  title: string
}

declare const process: FixtureProcess

declare module "node:process" {
  export function exit(code: number): never
  const process: FixtureProcess
  export default process
}
