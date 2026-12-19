export class Base {
  entry(): number { return this.step() }
  step(): number { return 0 }
}
export class Derived extends Base {
  override step(): number { return this.entry() }
}
