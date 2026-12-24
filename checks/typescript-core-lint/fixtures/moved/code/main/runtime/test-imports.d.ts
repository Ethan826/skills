declare module "fixture-test" {
  interface Test {
    (name: string, options?: { readonly only?: boolean | string; readonly skip?: boolean | string; readonly todo?: boolean | string }, body?: () => boolean): void
    readonly only: Test
    readonly skip: Test
    readonly todo: Test
    readonly group: Test
  }
  export const test: Test
  export const assert: { readonly deepEqual: (actual: unknown, expected: unknown) => void }
  export default test
}
declare module "other-test" {
  export const test: (name: string, options: { readonly skip: boolean }, body: () => boolean) => void
}
