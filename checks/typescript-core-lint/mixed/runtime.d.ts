interface FixtureProcess {
  exit(code: number): never
  exitCode: number
  title: string
}

declare var process: FixtureProcess

declare module "node:process" {
  export function exit(code: number): never
  const process: FixtureProcess
  export default process
}

declare module "process" {
  export { default, exit } from "node:process"
}
