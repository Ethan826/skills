export class Base {
  step(): number { return this.entry() }
  entry(): number { return 0 }
}
export class Derived extends Base {
  override entry(): number { return super.step() }
}
