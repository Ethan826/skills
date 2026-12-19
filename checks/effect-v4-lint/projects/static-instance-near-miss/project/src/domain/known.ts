export class Walk {
  static walk(): number { return 0 }
  walk(): number { return Walk.walk() }
}
