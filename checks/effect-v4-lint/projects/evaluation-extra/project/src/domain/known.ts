const entry = (): string => "entry"
const make = () => class {}
const decorate = (): ClassDecorator => (_klass) => {}
@decorate()
export class Shape extends make() {
  [entry()](): string { return entry() }
  static { entry() }
}
enum Choice { Value = entry().length }
export namespace Area { export const value = entry() }
export const choice = Choice.Value
