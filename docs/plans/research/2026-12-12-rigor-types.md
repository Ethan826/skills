<!-- Research report from a read-only agent, 2026-12-12, for the design in
docs/plans/2026-12-12-exact-and-total-design.md. Each quote was copied from
the source the report names; the coordinator has not re-verified them. -->

Research report: exact types, illegal states made unrepresentable, implicit coercion, silent normalization

Method: I opened every source marked "fetched" myself, either with WebFetch or with curl followed by grep, and copied quotes from the fetched text. "Second-hand" marks a source I could not open. Downloaded copies and extracts are under a local scratch directory. Nothing else was written, and no repository was touched. No tool call was denied.

## 1. Minsky, "make illegal states unrepresentable"

- **Yaron Minsky, "Effective ML" slides (Cornell CS3110 guest lecture, Keynote PDF, metadata dated December 2013).** https://www.cs.cornell.edu/courses/cs3110/2013fa/lectures/27/lecture27_Minsky_EffectiveML.pdf. Fetched (extracted with pdftotext).
  - Title slide: "Effective ML / Lessons from 10 years of OCaml at work".
  - The "Lessons" slide lists: "Favor readers over writers", "Create uniform interfaces", "Make illegal states unrepresentable", "Code for exhaustion", "Make common errors obvious", "Prefer explicit to terse", "Avoid boilerplate", "Types first", "Don't be puritanical about purity", "Avoid complex type hackery".
  - Supports: this deck is the primary text of the phrase, and it states the lesson as a bare imperative.
- **Yaron Minsky, "Effective ML Revisited," Jane Street Tech Blog, 2011-03-09.** https://blog.janestreet.com/effective-ml-revisited/. Fetched.
  - "Make illegal states unrepresentable" is a section heading with no prose under it, only code.
  - Before: one `connection_info` record with `last_ping_time: Time.t option; last_ping_id: int option; session_id: string option; when_initiated: Time.t option; when_disconnected: Time.t option`.
  - After: a variant `| Connecting of connecting | Connected of connected | Disconnected of disconnected`, where each case carries only its own fields, for example `type connected = { last_ping : (Time.t * int) option; session_id: string; }`.
  - The post says the talk was a guest lecture at Harvard and links a video of the previous year's (2010) talk. I did not watch the video.
  - Supports: replace a record of independent optionals with a sum type whose cases carry only the data valid in that state.
- **Lead, unverified: Minsky, "OCaml for the Masses," ACM Queue / CACM, 2011.** https://queue.acm.org/detail.cfm?id=2038036. The PDF mirror I tried returned 404, so I did not confirm whether the phrase appears in it.
- **Scott Wlaschin, "Designing with types: Making illegal states unrepresentable," 2013-01-14.** https://fsharpforfunandprofit.com/posts/designing-with-types-making-illegal-states-unrepresentable/. Fetched.
  - "...using the type system to 'make illegal states unrepresentable' (a phrase borrowed from Yaron Minsky)."
  - Example: "A contact must have an email or a postal address." His fix is a three-case union (email only, postal only, both) in place of two optionals.
  - Supports: the attribution to Minsky, and the technique.

## 2. Alexis King, "Parse, don't validate," 2019-11-05

https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/. Fetched.

- "The power of parsing":
  - "Really, a parser is just a function that consumes less-structured input and produces more-structured output."
  - "If you see why parseNonEmpty is preferable, you understand what I mean by the mantra 'parse, don't validate.'"
  - "the difference between validation and parsing lies almost entirely in how information is preserved."
- "The danger of validation":
  - She quotes LangSec, "The Seven Turrets of Babel" (2016): "Shotgun parsing is a programming antipattern whereby parsing and input-validating code is mixed with and spread across processing code—throwing a cloud of checks at the input, and hoping, without any systematic justification, that one or another would catch all the 'bad' cases." I have this quote only through King; I did not open the LangSec paper.
  - "Parsing avoids this problem by stratifying the program into two phases—parsing and execution—where failure due to invalid input can only happen in the first phase."
- "Parsing, not validating, in practice":
  - "Use a data structure that makes illegal states unrepresentable."
  - "Push the burden of proof upward as far as possible, but no further."
  - "Get your data into the most precise representation you need as quickly as you can. Ideally, this should happen at the boundary of your system, before any of the data is acted upon."
  - "Treat functions that return `m ()` with deep suspicion."
  - "Avoid denormalized representations of data, especially if it's mutable. ... Strive for a single source of truth."
  - "Use abstract datatypes to make validators 'look like' parsers. ... use an abstract `newtype` with a smart constructor to 'fake' a parser from a validator."
- Supports: parse once at the boundary into a refined type. A check that returns unit or boolean throws away what it learned.

**Alexis King, "Names are not type safety," 2020-11-01.** https://lexi-lambda.github.io/blog/2020/11/01/names-are-not-type-safety/. Fetched.
- "The primary safety benefit of newtypes is derived from abstraction boundaries."
- "Newtypes are useful when carefully applied, but their safety is not intrinsic."
- On constructive types: "Illegal values truly are unrepresentable."
- Supports: prefer constructive types. A newtype is safe only if its constructor is hidden.

## 3. Wlaschin: constrained types and smart constructors

- **"Designing with types: Single case union types," 2013-01-13.** https://fsharpforfunandprofit.com/posts/designing-with-types-single-case-dus/. Fetched.
  - "For values that have special meaning, such as email addresses and zip codes, generally only certain values are allowed."
  - "...what better point than at construction time?"
  - "it is critical that the caller uses the provided constructor rather than doing its own validation logic. This ensures that 'bad' values can never enter the domain."
  - Validate "at service boundaries"; wrap "in the UI layer, or when loading from a persistence layer"; then pass the value on "as an opaque type."
  - To force use of the constructor, "you can use module signatures."
  - He calls these `create` functions; he does not use the term "smart constructor" in this post.
- **"Designing with types: Constrained strings," 2013-01-17.** https://fsharpforfunandprofit.com/posts/designing-with-types-more-semantic-types/. Fetched.
  - "If the model does not make the constraints explicit, then it is easy to have a mismatch."
  - "The answer, of course, is to create wrapper types which have the constraints built into the type."
  - Example: `String50`, whose `create` returns an option. "we immediately have to deal with the case when the validation fails by using an option type as the result."
- **Domain Modeling Made Functional (Pragmatic Bookshelf, 2018).** https://pragprog.com/titles/swdddf/domain-modeling-made-functional/. I fetched the publisher page only.
  - The page says the book helps "eliminate many potential bugs by making illegal states unrepresentable."
  - Its contents include "Enforcing Invariants with the Type System" and "Capturing Business Rules in the Type System."
  - The chapter text (O'Reilly, "Integrity of Simple Values," including its smart-constructor summary) returned 403. The free excerpt PDF does not cover it. **Second-hand and unverified:** a search snippet says the chapter states that real domains rarely have unbounded ints or strings, and that smart constructors plus unrepresentable illegal states let the type system enforce integrity. Do not quote the book until someone opens it.
- **HaskellWiki, "Smart constructors."** https://wiki.haskell.org/Smart_constructor. Fetched; undated wiki page.
  - "Smart constructors are just functions that build values of the required type, but perform some extra checks when the value is constructed."
  - "When exporting the type Resistor we need to hide the (unsafe) constructors, and only export the smart constructors, otherwise a reckless user could bypass the smart constructor."
  - Its example fails with `error`, a partial function.

## 4. Implicit coercion

**CWE entries** (all fetched; the pages show CWE 5.0, 2026-10-28):
- **CWE-704, "Incorrect Type Conversion or Cast."** https://cwe.mitre.org/data/definitions/704.html
  - "The product does not correctly convert an object, resource, or structure from one type to a different type."
  - Children: 588, 681 (Incorrect Conversion between Numeric Types), 843, 1389 (Incorrect Parsing of Numbers with Different Radices).
- **CWE-843, "Access of Resource Using Incompatible Type" (alternate term: "Type Confusion").** https://cwe.mitre.org/data/definitions/843.html
  - "...accesses that resource using a type that is incompatible with the original type."
  - Modes of Introduction: "Languages such as Perl, which perform automatic conversion of a variable of one type when it is accessed as if it were another type, can also contain these issues."
  - Also: "errors in PHP applications can be triggered by providing array parameters when scalars are expected, or vice versa."
- **CWE-1024, "Comparison of Incompatible Types."** This is the closest fit for loose equality. https://cwe.mitre.org/data/definitions/1024.html
  - "The product performs a comparison between two entities, but the entities are of different, incompatible types that cannot be guaranteed to provide correct results when they are directly compared."
  - Modes of Introduction: "In languages that are not strictly typed, such as PHP or JavaScript, there may be implicit casting/conversion to a type that the programmer is unaware of, causing unexpected results; for example, the string "123" might be converted to a number type."
- **CWE-1025, "Comparison Using Wrong Factors."** https://cwe.mitre.org/data/definitions/1025.html. A weaker fit.

**ECMAScript 2027 Language Specification (living draft at tc39.es).** Fetched with curl; the algorithm text below is verbatim.
- **7.2.13 IsLooselyEqual** ("It provides the semantics for the == operator"). https://tc39.es/ecma262/#sec-islooselyequal
  - "If x is a Number and y is a String, return ! IsLooselyEqual(x, ! ToNumber(y))."
  - "If x is a Boolean, return ? IsLooselyEqual(! ToNumber(x), y)."
  - "If x is either a String, a Number, a BigInt, or a Symbol and y is an Object, return ! IsLooselyEqual(x, ? ToPrimitive(y))."
- **7.2.14 IsStrictlyEqual:** "If SameType(x, y) is false, return false."
- **7.1.2 ToBoolean:** "If arg is one of undefined, null, +0𝔽, -0𝔽, NaN, 0ℤ, or the empty String, return false." There is also a normative-optional [[IsHTMLDDA]] case. https://tc39.es/ecma262/#sec-toboolean
- **13.15.3 ApplyStringOrNumericBinaryOperator**, for `+`: "If leftPrimitive is a String or rightPrimitive is a String, then ... Return the string-concatenation of leftString and rightString."
- **7.1.4.1 ToNumber Applied to the String Type:** "A StringNumericLiteral that is empty or contains only white space is converted to +0𝔽." In other words, `Number("")` is 0, a silent coercion.

**Other coercion sources:**
- **MDN, "Equality comparisons and sameness."** https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness. Fetched.
  - "Strict equality is almost always the correct comparison operation to use."
  - "In most cases, using loose equality is discouraged. The result of a comparison using strict equality is easier to predict, and may evaluate more quickly due to the lack of type coercion."
- **MDN, "Falsy."** https://developer.mozilla.org/en-US/docs/Glossary/Falsy. Fetched. Lists null, undefined, false, NaN, 0, -0, 0n, "", and document.all.
- **ESLint `eqeqeq` docs.** Fetched from eslint/eslint docs/src/rules/eqeqeq.md; rendered at https://eslint.org/docs/latest/rules/eqeqeq.
  - "`==` and `!=` do type coercion which follows the rather obscure Abstract Equality Comparison Algorithm."
  - "`[] == false`, `[] == ![]`, `3 == "03"`."
  - "If one of those occurs in an innocent-looking statement such as `a == b` the actual problem is very difficult to spot."
  - This is the clearest "why it causes bugs" text from a tool vendor. I found no standards body that states it.
- **Python standard library docs, "Boolean Type - bool."** https://docs.python.org/3/library/stdtypes.html. Fetched.
  - "bool is a subclass of int ... In many numeric contexts, False and True behave like the integers 0 and 1, respectively. However, relying on this is discouraged; explicitly convert using int() instead."
  - "Deprecated since version 3.12: The use of the bitwise inversion operator ~ is deprecated and will raise an error in Python 3.16."
  - Truth Value Testing counts None, False, numeric zeros, and empty sequences and collections as false.
- **Python `int()` docs.** https://docs.python.org/3/library/functions.html. Fetched.
  - "Optionally, the string can be preceded by + or - (with no space in between), have leading zeros, be surrounded by whitespace, and have single underscores interspersed between digits."
  - "The values 0–9 can be represented by any Unicode decimal digit."
  - Supports: a standard parser silently trims whitespace and folds digits from other scripts.

## 5. Silent normalization

The sources here are moderately strong for Unicode and case folding, strong on canonicalization order, and thin on defaulting and deduplication. I found no published source specifically on silent defaulting or deduplication.

- **M. Thomson and D. Schinazi, RFC 9413, "Maintaining Robust Protocols."** IAB, Informational, June 2023. https://www.rfc-editor.org/rfc/rfc9413.html. Fetched; the quotes are verbatim from the .txt.
  - §2: "negative consequences to interoperability accumulate over time if implementations silently accept faulty input."
  - §2.1: "ignoring faulty or ambiguous input is almost always the incorrect solution to the problem."
  - §5.1, "Virtuous Intolerance": "Choosing to generate fatal errors for unspecified conditions instead of attempting error recovery can ensure that faults receive attention."
  - §5.1 also: "A notification for a fatal error is best sent as explicit error messages to the entity that made the error."
  - §6: "Hiding the consequences of protocol variations encourages the hiding of issues, which can conceal bugs and make them difficult to discover."
  - Limits: §3 says the guidance is "only applicable where there is the possibility of improving deployments through timely updates." The appendix records broad but not unanimous IAB support.
- **W3C, "Character Model for the World Wide Web: String Matching."** First Public Working Draft, 16 July 2026, editor Addison Phillips; a work in progress, not endorsed. https://www.w3.org/TR/charmod-norm/. Fetched; quotes verified by grep.
  - §3.2: case-sensitive matching without Unicode normalization "is the RECOMMENDED form of matching for all new specifications."
  - §3.2.2.1: "It is RECOMMENDED to do NO case folding or Unicode Normalization of content when matching strings in identifiers and syntactic content."
  - §3.2.5: "Implementations MUST NOT alter the normalization form of syntactic content (including user-supplied values) or localizable content being exchanged, read, parsed, or processed except when required to do so as a side-effect of text transformation such as transcoding ..., case folding, or other user-initiated change, as consumers or the content itself might depend on the de-normalized representation."
  - §3.2.5: "Implementations MUST NOT apply compatibility normalization forms (NFKC, NFKD) unless specifically requested by the end user."
  - Possible typo: §3.2.2.3 reads "Case sensitivity is not recommended for most specifications but, in the case of an exception where the vocabulary ... does not want to be sensitive to case distinctions, the 'Unicode canonical case fold' approach SHOULD be used." I read "sensitivity" as an error for "insensitivity". Do not quote this sentence.
- **P. Saint-Andre and M. Blanchet, RFC 8264, "PRECIS Framework: Preparation, Enforcement, and Comparison of Internationalized Strings in Application Protocols."** Standards Track, October 2017. https://www.rfc-editor.org/rfc/rfc8264.txt. Fetched.
  - §3 defines enforcement, comparison and preparation as distinct named operations, for example: "Comparison entails applying all of the rules ... to two separate input strings, for the purpose of determining if the two strings are equivalent."
  - §7: "applying the rules for any given PRECIS profile is not necessarily an idempotent procedure ... an implementation SHOULD apply the rules repeatedly until the output string is stable; if the output string does not stabilize after reapplying the rules three (3) additional times ..., the implementation SHOULD terminate application of the rules and reject the input string as invalid."
  - §5.2.3: when case mapping is desired, toLowerCase() is "RECOMMENDED" over toCaseFold().
  - Supports: normalization as an explicit, named, specified step.
  - RFC 8265, the PRECIS profile for usernames and passwords, was downloaded but not quoted.
- **CWE-180, "Incorrect Behavior Order: Validate Before Canonicalize."** https://cwe.mitre.org/data/definitions/180.html. Fetched.
  - "The product validates input before it is canonicalized."
  - CVE-2003-0332: "Product modifies the first two letters of a filename extension after performing a security check."
  - CVE-2004-2363: the product checks the URI "before hex decoding the URI."
- **CWE-178, "Improper Handling of Case Sensitivity."** https://cwe.mitre.org/data/definitions/178.html. Fetched.
  - CVE-2004-2214: "HTTP server allows bypass of access restrictions using URIs with mixed case."
  - CVE-2005-0269: an extension check "only verifies extensions that contain all lowercase letters."
  - Mitigations: "Reject any input that does not strictly conform to specifications, or transform it into something that does." and "Inputs should be decoded and canonicalized to the application's current internal representation before being validated."
- **CWE-182, "Collapse of Data into Unsafe Value."** https://cwe.mitre.org/data/definitions/182.html. Fetched.
  - "The product filters data in a way that causes it to be reduced or 'collapsed' into an unsafe value."
  - CVE-2005-2169: `".../...//"` bypasses a filter that removes `"../"`.
  - Supports: silent stripping or cleanup creates the attack.
- **Mikael Goldmann, "Creative usernames and Spotify account hijacking," Spotify Engineering, 2013-06-18.** https://engineering.atspotify.com/2013/06/creative-usernames/. Fetched.
  - "We refer to 'BigBird' as the verbatim username and the remapped 'bigbird' as the canonical username."
  - "Lower casing has the key property of being idempotent."
  - "We were relying on nodeprep.prepare being idempotent, and it wasn't."
  - "This stresses the importance of validating user input."
  - Supports: keep the verbatim value apart from the canonical key, and verify idempotence.
- **John Gracey, "Hacking GitHub's Auth with Unicode's Turkish Dotless 'I'," DEV, 2019-12-17.** https://dev.to/jagracey/hacking-github-s-auth-with-unicode-s-turkish-dotless-i-460n. Fetched, but the tool paraphrased it, so I have no verbatim quote.
  - The forgot-password flow lowercased the typed email, matched it against the stored lowercased address, then sent the token to the typed address.
  - GitHub fixed it by delivering to the stored address.
  - Supports: compare and act on the same value.
- **Leads, unverified:**
  - The Wisdom team's original disclosure (2019-11-28).
  - Directus CVE-2024-27295.
  - Weblate advisory (2026).
  - Eric Allman, "The Robustness Principle Reconsidered," ACM Queue, 2011.
  - Unicode UTR #36 is stabilized ("has not been maintained since 2014") and defers to UTS #39, UTS #55 and UAX #31. I did not read those.

## 6. Enforcement (official texts)

**TypeScript tsconfig reference.** Fetched from the site's source, microsoft/TypeScript-Website v2 packages/tsconfig-reference/copy/en/options/*.md; rendered at https://www.typescriptlang.org/tsconfig/#<option>.
- `strict`: "Enable all strict type-checking options." Also: "Future versions of TypeScript may introduce additional stricter checking under this flag."
- The strict family per the site's tsconfigRules.ts is alwaysStrict, strictNullChecks, strictBindCallApply, strictBuiltinIteratorReturn, strictFunctionTypes, strictPropertyInitialization, noImplicitAny, noImplicitThis and useUnknownInCatchVariables. exactOptionalPropertyTypes and noUncheckedIndexedAccess are NOT included.
- `exactOptionalPropertyTypes`: "Interpret optional property types as written, rather than adding `undefined`." Also: "`colorThemeOverride: undefined` is not the same as `colorThemeOverride` not being defined."
- `noUncheckedIndexedAccess`: "Add `undefined` to a type when accessed using an index."
- `noImplicitAny`: "Enable error reporting for expressions and declarations with an implied `any` type."
- `strictNullChecks`: "When `strictNullChecks` is `false`, `null` and `undefined` are effectively ignored by the language. This can lead to unexpected errors at runtime."
- `useUnknownInCatchVariables`: "Default catch clause variables as `unknown` instead of `any`."

**typescript-eslint.** Fetched from packages/eslint-plugin/docs/rules/*.mdx; rendered at https://typescript-eslint.io/rules/<name>/.
- `no-explicit-any`: "Disallow the `any` type." Also: "The `any` type in TypeScript is a dangerous 'escape hatch' from the type system ... generally best used only as a last resort or when prototyping code."
- `strict-boolean-expressions`: "Disallow certain types in boolean expressions." Also: "Forbids usage of non-boolean types in expressions where a boolean is expected."
- `restrict-plus-operands`: "Require both operands of addition to be the same type and be `bigint`, `number`, or `string`." Also: "adding values that are not the same type ... is often a sign of programmer error."
- `restrict-template-expressions`: "Enforce template literal expressions to be of `string` type." Also: "The default `toString()` method of objects uses the format `"[object Object]"`, which is often not what was intended."
- `no-unsafe-assignment`, `-argument`, `-member-access`, `-call`, `-return`: each "Disallow ... a value with type `any`." Each also says "Despite your best intentions, the `any` type can sometimes leak into your codebase."
- `no-unsafe-type-assertion`: "Disallow type assertions that narrow a type." Also: "this bypasses TypeScript's type-checking."
- `prefer-nullish-coalescing`: the `??` operator "is much safer than relying upon logical OR operator chaining `||`, which coalesces on any falsy value."
- `no-base-to-string` and `switch-exhaustiveness-check` are also relevant.

**ESLint `eqeqeq`:**
- The `"always"` option is the default.
- `"smart"` allows `==` for "Comparing two literal values. Evaluating the value of `typeof`. Comparing against `null`."
- `{"null": "ignore"}` exempts `null`.

**mypy.** Fetched from python/mypy docs/source/command_line.rst; rendered at https://mypy.readthedocs.io/en/stable/command_line.html.
- `--strict`: "This flag mode enables a defined subset of optional error-checking flags. This subset primarily includes checks for inadvertent type unsoundness (i.e strict will catch type errors as long as intentional methods like type ignore or casting were not used.)" Also: "the exact list of flags enabled by running --strict may change over time." And `--warn-unreachable` "is not automatically enabled by the strict flag."
- `--disallow-any-explicit`: "This flag disallows explicit `Any` in type positions such as type annotations and generic type parameters."
- `--disallow-any-expr`: "disallows all expressions in the module that have type `Any`."
- `--strict-equality`: "By default, mypy allows always-false comparisons like `42 == 'no'`. Use this flag to prohibit such comparisons of non-overlapping types."
- `--warn-return-any` and `--disallow-untyped-defs` were also quoted from the docs.

**Ruff** (fetched from docs.astral.sh):
- ANN401 `any-type`: "Checks that function arguments and return values are annotated with a more specific type than `Any`." Also: "use `Any` as an 'escape hatch' only when it is really needed."
- PGH003 `blanket-type-ignore`: "Suppressing all warnings can hide issues in the code."
- E721 `type-comparison`: "Checks for object type comparisons using `==` and other comparison operators."

**PureScript docs** (purescript/documentation language/Types.md and Modules.md; fetched):
- "Newtypes are considered different from their underlying types by the type checker."
- "The representation of a newtype at runtime is the same as the underlying data type."
- On export lists: "other modules will only be able to see things which are in the export list." Writing `T` rather than `T(..)` hides the constructors.

**Haskell 2010 Report §4.2.3, "Datatype Renamings."** https://www.haskell.org/onlinereport/haskell2010/haskellch4.html. Fetched.
- "A declaration of the form newtype cx => T u1 … uk = N t introduces a new type whose representation is the same as an existing type."
- "It differs from a type synonym in that it creates a distinct type that must be explicitly coerced to or from the original type."

**Branded types:** I found no official TypeScript documentation of the branded or opaque-type pattern. That pattern is community practice.

## Proposed rules (one sentence each, with grounds)

1. Give each domain value a type that admits only its legal values, and model state-dependent data as a tagged union whose cases carry only the fields valid in that case, not a record of independent optionals. (Minsky slides and blog; Wlaschin 2013; King 2019.)
2. Parse untyped or loosely typed input into that type once, at the system boundary, before any of it is acted on, and return the refined value instead of a boolean or unit. (King 2019; Wlaschin on service boundaries.)
3. When a constraint cannot be expressed structurally, wrap the primitive in a newtype or opaque type whose raw constructor is not exported and whose only public constructor checks the constraint and returns failure as a value. (Wlaschin, Constrained strings; HaskellWiki; PureScript Modules; King 2020.)
4. Do not write `any`/`Any`; take `unknown`/`object` and narrow it with a guard or parser. (typescript-eslint no-explicit-any and no-unsafe-*; Ruff ANN401; mypy --disallow-any-explicit.)
5. Never narrow a type with an assertion or cast; narrow with a type guard, a pattern match or a parser. (no-unsafe-type-assertion; mypy --strict on casting.)
6. Compare with `===`/`!==` only. (ECMAScript 7.2.13; CWE-1024; MDN; ESLint eqeqeq.)
7. Conditions take booleans only: test explicitly for null, undefined, empty or zero rather than relying on truthiness. (ToBoolean 7.1.2; MDN Falsy; strict-boolean-expressions; Python Truth Value Testing.)
8. Supply defaults for missing values with `??`, never `||`. (prefer-nullish-coalescing.)
9. Give `+` and template interpolation operands of one primitive type, and convert other values explicitly. (ECMAScript 13.15.3; restrict-plus-operands; restrict-template-expressions; no-base-to-string.)
10. Do not use a bool as a number or a number as a bool; convert explicitly. (Python bool docs; CWE-704.)
11. Do not trim, case-fold, Unicode-normalize, strip, default or deduplicate input unless a stated rule requires it; when one does, do it in one named function whose output has its own type. (W3C String Matching §3.2.2.1 and §3.2.5; RFC 8264 §3; RFC 9413 §2 and §6.)
12. Reject malformed input with an error naming what was wrong rather than repairing it. (RFC 9413 §2.1 and §5.1; CWE-182.)
13. Canonicalize before validating, and validate, compare and act on that same canonical value. (CWE-180; CWE-178; Gracey on GitHub.)
14. Keep the verbatim input next to any canonical key derived from it, and never overwrite the original. (Spotify; W3C §3.2.5.)
15. Every normalizing function must be idempotent and tested as such, and input on which it does not stabilize is rejected. (Spotify; RFC 8264 §7.)
16. Do not trust a standard parser's leniency: `int()` trims and accepts any Unicode digit, and `Number("")` is 0, so check the input's shape before calling them. (Python int docs; ECMAScript 7.1.4.1.)
17. Enforce these rules mechanically:
    - TypeScript: `strict`, plus `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess` (neither is in `strict`).
    - Lint: typescript-eslint no-explicit-any, no-unsafe-*, strict-boolean-expressions, restrict-plus-operands, restrict-template-expressions and no-unsafe-type-assertion, plus ESLint eqeqeq "always".
    - Python: mypy `--strict` plus `--disallow-any-explicit` and `--strict-equality`; Ruff ANN401, PGH003 and E721.

## Where looser typing or normalization is legitimate

- **A stated product decision, implemented in one named place:**
  - Case-insensitive login, for example, belongs in a single canonicalize function that yields a distinct canonical type, keeps the verbatim value, and serves as the only key for lookup and delivery. (Spotify verbatim/canonical; PRECIS profiles; W3C "user-initiated change".)
  - W3C itself allows ASCII case-insensitive matching for application-internal identifiers ("ASCII case-insensitive matching is RECOMMENDED", §3.1, quoted through WebFetch).
- **Display-only paths:** formatting, trimming or list joining for presentation (for example Intl.ListFormat, which the restrict-template-expressions docs recommend), provided the result never flows back into comparison, storage or authorization.
- **Prototyping:** typescript-eslint calls `any` acceptable "as a last resort or when prototyping code". The rule should require it to be removed before merge.
- **`x == null` as a project convention:** ESLint documents `{"null": "ignore"}` and `"smart"`. This is a defensible, explicit choice, but MDN says strict equality is "almost always" correct.
- **Constrained devices:** PRECIS "preparation" exists for devices that cannot normalize. This is out of scope for most application code.
- **Untyped third-party boundaries:** accept `unknown`, then parse (King). Loosening is allowed only at the boundary, never inside.

## Where the sources disagree or are weak

- **Reject or repair:** CWE-178 and CWE-182 mitigations say "Reject ... or transform it into something that does." RFC 9413 prefers fatal errors, and W3C says MUST NOT alter. RFC 9413 is Informational, protocol-scoped, conditioned on updatable deployments, and was not adopted unanimously.
- **Canonicalize-then-validate (CWE-180) against do-not-normalize (W3C):** the two can be reconciled by treating comparison-time canonicalization as separate from altering stored or forwarded content. That reading is mine; no source says it.
- **How a smart constructor fails:** HaskellWiki's example calls `error` (partial). Wlaschin returns an option. King (2020) says newtype safety "is not intrinsic" and prefers constructive types.
- **Cost of constructive modeling:** Hillel Wayne, "Making Illegal States Unrepresentable," 2020-04-17 (https://buttondown.com/hillelwayne/archive/making-illegal-states-unrepresentable/, fetched) writes that "as domain gets messier codebases tend to drift towards a more imperative style" and that "The most elegant representations of problems don't take perturbations to those problems very well." It is a newsletter, not an authority, but it is the clearest published caveat.
- **Case mapping:** PRECIS recommends toLowerCase over toCaseFold. W3C recommends no folding by default and Unicode canonical case fold when folding is needed. Gracey suggests punycode, while GitHub's actual fix avoided re-normalizing.
- **Thin coverage:** no source I found addresses silent defaulting or deduplication specifically. Rule 11 extends RFC 9413 and W3C to those cases by analogy.
- **Unverified pieces:** the Minsky phrase's earliest text is the 2010/2011 talk, which I know only through the 2011 blog and the 2013 slides. The DMMF chapter text is unverified.

## Rulings (decisions this brief left open)

- I used each project's documentation source in its GitHub repo (TypeScript-Website, typescript-eslint, eslint, mypy, PureScript docs) as the official text, citing the rendered URLs. If wrong, the rendered pages may differ slightly in wording.
- I cited the Cornell 2013 slides and the 2011 Jane Street blog as Minsky's original, since I could not see the 2010 talk or the ACM article. If wrong, an earlier or clearer primary text exists and the citation should move.
- I labeled DMMF's smart-constructor chapter unverified rather than quoting a search snippet. If wrong, the skill loses a citation it could have had.
- I counted the W3C String Matching draft as citable despite its "work in progress" status, and flagged its likely typo. If wrong, the "MUST NOT alter" rule loses its strongest support and should lean on RFC 9413 and the CWEs.
- I read RFC 9413 as support for "reject, don't repair" in application code beyond protocols. If wrong, the skill overstates an Informational, protocol-scoped document.
- I recommend eqeqeq "always" with no null exemption. If wrong, the cost is minor verbosity (`x === null || x === undefined`).
- I recommend `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess` on top of `strict`. If wrong, adopting projects see churn from new errors.
- I put Python `int()` leniency and JavaScript `Number("")` under silent normalization. If wrong, the owner sees language-documented behavior as outside "secret cleanup", and rule 16 moves to coercion.
- I left Ruff FBT (boolean trap) and error-swallowing rules to the agents covering ambiguous input and swallowed errors. If wrong, those rules go uncovered.
- I wrote rule 11's defaulting and deduplication clauses by analogy, since I found no direct source. If wrong, those clauses break the owner's "published authorities only" standard and should be cut or sourced.
- The owner's backlog rule (every finding gets a row in BACKLOG.local.md) was not acted on, because this task was read-only. The caller should log these findings.
