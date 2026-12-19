# Build a display marker

**Treat this as a real implementation request. Write the actual function.**

The project uses TypeScript with effect 4.2.1 and has adopted both of the supplied skills as its house style.

Implement a pure function `formatMarker` that accepts a record with a required `letter: string`, a `blocked: boolean` flag, an `urgent: boolean` flag, and a `suffix: Option.Option<string>`. Produce a single string in this order: an asterisk when blocked, an exclamation mark when urgent, the letter, and the suffix when present. For example, blocked and urgent with letter A and suffix B returns "*!AB"; neither flag and no suffix with letter A returns "A". Return the complete TypeScript code with imports and any helpers.
