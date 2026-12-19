export class Base {
  static entry(): number { return this.step() }
  static step(): number { return 0 }
}
export class Derived extends Base {
  static override step(): number { return this.entry() }
}
