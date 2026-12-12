<!-- Research report from a read-only agent, 2026-12-12, for the design in
docs/plans/2026-12-12-exact-and-total-design.md. Each quote was copied from
the source the report names; the coordinator has not re-verified them. -->

REPORT: Totality, divergence, partial functions, exhaustive case handling

Unless a source is marked otherwise, I downloaded and read it myself on 2026-12-12. Quotes are verbatim, with whitespace normalized. Scratch copies are in a local scratch directory. I edited no repository.

== 1. Divergence: the definition and where it comes from ==

S1. Wikipedia, "Divergence (computer science)", current revision, https://en.wikipedia.org/wiki/Divergence_(computer_science). Fetched as raw wikitext.
- Lead: "a computation is said to diverge if it does not terminate or terminates in an exceptional state." It cites Hoare 1969 at p. 377. The next sentence, "Otherwise it is said to converge.", carries a {{cn}} (citation needed) tag.
- Lambda calculus: "an expression is divergent if it has no normal form." Cited to Pierce 2002, p. 65.
- Denotational semantics: f : A -> B is modeled as "f : A ∪ {⊥} -> B ∪ {⊥} where ⊥ (bottom) indicates that the object function or its argument diverges." This section cites nothing.
- Process calculi: a computation diverges "if it fails to be productive (i.e. to continue producing an action within a finite amount of time)."
- Supports: the owner's definition of "divergent" matches the article's lead sentence word for word.
- Citation-accuracy finding: the Hoare cite says p. 377, but the paper runs pp. 576-583. The passage is on p. 579 (S2), and Hoare never uses the word "diverge." A skill should cite Hoare p. 579 directly, not the Wikipedia pinpoint.

S2. C. A. R. Hoare, "An Axiomatic Basis for Computer Programming", Communications of the ACM 12(10), 1969, pp. 576-583. Fetched as a scan (https://www.cs.cmu.edu/~crary/819-f09/Hoare69.pdf); I rendered the page and read it.
- Quote, p. 579, section 4: the axioms "give no basis for a proof that a program successfully terminates. Failure to terminate may be due to an infinite loop; or it may be due to violation of an implementation-defined limit, for example, the range of numeric operands, the size of storage, or an operating system time limit." He goes on to recommend proving "conditional" correctness and relying "on an implementation to give a warning if it has had to abandon execution of the program as a result of violation of an implementation limit."
- Supports: this is where "terminates in an exceptional state" comes from. Hoare puts resource-limit aborts (overflow, out of memory, timeouts) in the same class as infinite loops.

S3. Benjamin C. Pierce, CIS 500 "Software Foundations" lecture slides, 25 September 2002, University of Pennsylvania (instructor confirmed on the course page), https://www.seas.upenn.edu/~cis5000/cis500-f02/lectures/0925.pdf.
- Quote, slides 19-21: "A normal form is a term that cannot take an evaluation step. A stuck term is a normal form that is not a value." Then: "omega = (λx. x x) (λx. x x) ... Note that omega evaluates in one step to itself! So evaluation of omega never reaches a normal form: it diverges."
- Supports: in Pierce's own framing, divergence means non-termination, and a run-time error (a stuck term) is a separate notion.
- The TAPL book itself (MIT Press 2002, p. 65 per Wikipedia) is UNVERIFIED. I did not open it. The only full-text copy I found is a probably unauthorized PDF on a course site, and I did not use it. The TAPL table of contents (https://www.cis.upenn.edu/~bcpierce/tapl/contents.pdf) confirms that sections 11.11 "General Recursion", 12 "Normalization" and 14 "Exceptions" exist. I have no accessible excerpt on bottom.

== 2. Turner, "Total Functional Programming" ==

S4. D. A. Turner, "Total Functional Programming", Journal of Universal Computer Science 10(7), 2004, pp. 751-768. https://www.jucs.org/jucs_10_7/total_functional_programming/jucs_10_07_0751_0768_turner.pdf. Full text read.
- The argument (p. 753, section 2): "In conventional functional programming if we have an expression e of type Int say, we know that if evaluation of e terminates successfully the result will be an integer – but the evaluation might fail to terminate, or might result in an error condition. In total functional programming if we have a well-typed expression e of type Int we know that evaluation of e will terminate with an integer result. There are no run-time errors and everything terminates." Also: "In the semantics of partial functional programming each type T contains an extra element ⊥T to denote errors and non-terminations." Turner's ⊥ therefore covers both errors and non-termination, which matches the owner's sense of divergence.
- Thesis (p. 753): "What we have been doing is partial functional programming. What we should be doing is total functional programming."
- What totality buys (sections 2.1-2.3): simpler proof theory (with ⊥ present, "we cannot assume e - e = 0"); simpler language design (strictness choices "go away"); and freedom of evaluation order (strong Church-Rosser).
- RULE 1, p. 757: "All case analysis must be complete. So where a function is defined by pattern matching, every constructor of the argument type must be covered and in a set of guarded alternatives, the terminating 'otherwise' case must be present." Then: "In the same spirit any built in operations must be total. This will involve a some non-standard decisions - for example we will have 0 / 0 = 0".
- On hd, pp. 757-758. Two remedies: "Supply an extra argument to hd, which is the value to be returned if the list is empty" or "Don't use hd. Instead always do a case analysis, using pattern matching and including a case for the empty list." He adds: "Both of these are workable and force you to pay attention to exactly those boundary cases which are likely to cause trouble," and calls subtypes "such as non-empty-List" "a more elegant solution."
- RULE 2: type recursion must be covariant. RULE 3, p. 759: "Each recursive function call must be on a syntactic sub-component of its formal parameter."
- What it gives up, p. 755, section 2.4: "1. Our programming language is no longer Turing complete! 2. If all programs terminate, how do we write an operating system?" His answer to 2 is codata, which must be productive. On 1, p. 766, he cites the theorem that some always-terminating programs, including the language's own interpreter, cannot be written in it.
- Escape hatches, pp. 766-767: "there will always be at least one place – in the loader for example – where we are obliged to escape from the type discipline ... One the rare occasions when we need to we can open an escape hatch, such as Haskell's UnsafePerformIO." He frames the choice as "A) Security ... B) Universality".
- Supports: totality as a discipline; complete case analysis; partiality confined to rare, marked places.
- Note: Turner's 0/0 = 0 and his default-argument hd are silent normalization, which conflicts with the owner's other principle (see Disagreements).

== 3. Partial functions in practice ==

S5. GHC base library documentation, Data.List (base-4.22.1.0), https://hackage.haskell.org/package/base/docs/Data-List.html.
- head carries the compiler WARNING text: "This is a partial function, it throws an error on empty lists. Use pattern matching, uncons or listToMaybe instead. Consider refactoring to use Data.List.NonEmpty." It is silenced with -Wno-x-partial.
- tail: "Replace it with drop 1, or use pattern matching or uncons instead."
- last: "WARNING: This function is partial. Consider using unsnoc instead."

S6. Same library, Data.Maybe, https://hackage.haskell.org/package/base/docs/Data-Maybe.html.
- fromJust: "WARNING: This function is partial. You can use case-matching instead."
- On Maybe: "Using Maybe is a good way to deal with errors or exceptional cases without resorting to drastic measures such as error."

S7. GHC User's Guide 9.14.2, "Warnings and sanity-checking", https://downloads.haskell.org/ghc/latest/docs/users_guide/using-warnings.html.
- -Wx-⟨category⟩ (since 9.8.1, on by default): "Causes a warning to be emitted when a module, function or type with a WARNING in "x-⟨category⟩" pragma is used."
- -Wincomplete-patterns: "warns about places where a pattern-match might fail at runtime ... This option isn't enabled by default because it can be a bit noisy, and it doesn't always indicate a bug in the program. However, it's generally considered good practice to cover all the cases in your functions, and it is switched on by -W."
- -Wall additionally turns on -Wincomplete-uni-patterns, -Wincomplete-record-updates and -Wincomplete-record-selectors.

S8. Haskell Core Libraries Committee, "Warning for head and tail" migration guide (proposal issue #87; scheduled for GHC 9.8), https://github.com/haskell/core-libraries-committee/blob/main/guides/warning-for-head-and-tail.md. Base docs link to it.
- Its suggested replacement for head foo is an explicit match whose empty branch is `[] -> error "<explain, why it is impossible to encounter an empty list here>"`.
- "It is even better to enforce non-emptiness of the list in types, using Data.List.NonEmpty. This might however require non-local refactoring."
- Supports: the preferred fix order is (a) a type that rules out the case, then (b) an explicit match whose impossible branch states why it is impossible.

S9. HaskellWiki, "Avoiding partial functions", https://wiki.haskell.org/Avoiding_partial_functions.
- "If you use them, you always risk to end up with an undefined."
- "Wherever we write "check whether x is in the domain of f before computing f x", we replace it by combination of check and computation of f."
- Gives rewrites: `if isNothing mx then g else h (fromJust mx)` becomes `maybe g h mx`; `xs!!k` behind a length check becomes `case drop k xs of`.
- Supports: no "check, then call the partial function" code. Fuse the check and the access.

S10. PureScript Prim docs, Partial class, https://pursuit.purescript.org/builtins/docs/Prim. Quote: "The Partial type class is used to indicate that a function is partial, that is, it is not defined for all inputs. In practice, attempting to use a partial function with a bad input will usually cause an error to be thrown, although it is not safe to assume that this will happen in all cases."

S11. purescript-partial README (purescript org), https://github.com/purescript/purescript-partial, plus Pursuit docs for Partial and Partial.Unsafe.
- "It's important that types tell the truth wherever possible."
- "in certain contexts, you know that e.g. an Either value is always going to be Right, but you can't prove that to the type checker, and so you want an escape hatch ... This is often the case when performance is important."
- "The rule of thumb is to put unsafePartial at the level of your program such that the types tell the truth, and the part of your program responsible for making sure a use of a partial function is safe is also the part where the unsafePartial is."
- On propagating the constraint: "it is still the caller's responsibility to make sure they supply a non-empty list."
- Compiler error text it shows: "A case expression could not be determined to cover all inputs ... Alternatively, add a Partial constraint to the type of the enclosing value."
- Supports: partiality is visible in the type, and it is discharged at exactly the place that guarantees the invariant.

== 4. Exhaustiveness ==

S12. Luc Maranget, "Warnings for pattern matching", Journal of Functional Programming 17(3):387-421, 2007, DOI 10.1017/S0956796807006223 (metadata checked on Crossref). I read the author's preprint, headed "Under consideration for publication in J. Functional Programming", at http://moscova.inria.fr/~maranget/papers/warn/warn.pdf. Page numbers below are the preprint's, not the journal's.
- p. 1: "This style of reasoning calls for two basic checks: Are all cases considered? And, is any case subsumed by some others? ... ML compilers should normally flag pattern matching expressions that do not comply with those two basic assumptions."
- pp. 31-32: "we believe that providing warnings against statically checkable, common, programming errors is an important feature of any mature compiler. And of course, we also believe useless clauses and non-exhaustive matches to be such errors."
- Section 5 makes the warning name a counterexample value, e.g. "_::_".
- Supports: non-exhaustive and redundant matches count as errors, and the compiler should report them.

S13. TypeScript Handbook, "Narrowing", section "Exhaustiveness checking", https://www.typescriptlang.org/docs/handbook/2/narrowing.html.
- Quote: "The never type is assignable to every type; however, no type is assignable to never (except never itself). This means you can use narrowing and rely on never turning up to do exhaustive checking in a switch statement."
- The example is `default: const _exhaustiveCheck: never = shape;`. Then: "Adding a new member to the Shape union, will cause a TypeScript error: ... Type 'Triangle' is not assignable to type 'never'."

S14. typescript-eslint, switch-exhaustiveness-check, https://typescript-eslint.io/rules/switch-exhaustiveness-check/.
- "However, if the union type or the enum changes, it's easy to forget to modify the cases to account for any new types."
- On considerDefaultExhaustiveForUnions (default false): "Keeping this option disabled can be useful if you want to make sure every value added to the union receives explicit handling, with the default case reserved for reporting an error."
- On allowDefaultCaseForExhaustiveSwitch (default true): "When a switch statement over a union type is exhaustive, a final default case would be a form of dead code. Additionally, if a new value is added to the union type and you're using considerDefaultExhaustiveForUnions, a default would prevent the switch-exhaustiveness-check rule from reporting on the new case not being handled in the switch statement."
- Caveat: "It can sometimes be useful to include a redundant default case on an exhaustive switch statement if it's possible for values to have types not represented by the union type. For example, in applications that can have version mismatches between clients and servers..."
- requireDefaultForNonUnion: "This is generally desirable so that number and string switches will be subject to the same exhaustive checks."

S15. The Rust Programming Language (the book), ch. 6.2, https://doc.rust-lang.org/book/ch06-02-match.html.
- Quote: "Matches in Rust are exhaustive: We must exhaust every last possibility in order for the code to be valid. Especially in the case of Option<T>, when Rust prevents us from forgetting to explicitly handle the None case, it protects us from assuming that we have a value when we might have null."
- The book also accepts `_` as meeting exhaustiveness on a u8: "we haven't forgotten anything."

S16. The Rust Reference, "non_exhaustive" attribute, https://doc.rust-lang.org/reference/attributes/type_system.html.
- "The non_exhaustive attribute indicates that a type or variant may have more fields or variants added in the future."
- "Within the defining crate, non_exhaustive has no effect."
- "When pattern matching on a non-exhaustive enum, matching on a variant does not contribute towards the exhaustiveness of the arms." Its example: "Cannot match on a non-exhaustive enum without including a wildcard arm."

S17. rustc lint listing, non_exhaustive_omitted_patterns (allow-by-default; needs the unstable feature gate non_exhaustive_omitted_patterns_lint), https://doc.rust-lang.org/rustc/lints/listing/allowed-by-default.html. Quote: "The #[non_exhaustive] annotation forces matches to use wildcards, so exhaustiveness checking cannot be used to ensure that all fields/variants are matched explicitly. To remedy this, this allow-by-default lint warns the user when a match mentions some but not all of the fields/variants."

S18. Effect documentation, v4, "Pattern Matching", https://effect.website/docs/v4/code-style/pattern-matching (the v3 page has the same wording). Quote: "The Match.exhaustive method finalizes the pattern matching process by ensuring that all possible cases are accounted for. If any case is missing, TypeScript will produce a type error." Match.orElse "defines a fallback value to return when no other patterns match."

The case against a default branch that hides new variants. All of these are published; none is my own derivation.
- S19. Yaron Minsky and Anil Madhavapeddy, Real World OCaml, 2nd ed., chapter "Variants", section "Catch-All Cases and Refactoring", https://dev.realworldocaml.org/variants.html. Quotes: "a useful rule of thumb is to avoid catch-all cases in pattern matches." / "Because of the catch-all case, we'll no longer be warned about missing the Bold case. That's why you should beware of catch-all cases: they suppress exhaustiveness checking." / "Catch-all cases are generally a bad idea."
- S20. OCaml manual, compiler warnings list, https://ocaml.org/manual/latest/comp.html. Warning 4, fragile-match: "Fragile pattern matching: matching that will remain complete even if additional constructors are added to one of the variant types matched."
- S21. Clippy lint list, https://rust-lang.github.io/rust-clippy/master/index.html. wildcard_enum_match_arm (restriction): "Checks for wildcard enum matches using _. Why restrict this? New enum variants added by library updates can be missed." match_wildcard_for_single_variants (pedantic) gives the same reason.
- S14's considerDefaultExhaustiveForUnions text, quoted above, makes the same point.

== 5. Unchecked indexing and non-null assertions ==

S22. TSConfig reference, noUncheckedIndexedAccess, https://www.typescriptlang.org/tsconfig/noUncheckedIndexedAccess.html. Quote: "Turning on noUncheckedIndexedAccess will add undefined to any un-declared field in the type."

S23. TypeScript 4.1 release notes, "Checked Indexed Accesses", https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-1.html.
- "most values in JavaScript do not support every potential property name."
- "Under this new mode, every property access (like foo.bar) or indexed access (like foo["bar"]) is considered potentially undefined."
- "One consequence ... is that indexing into an array is also more strictly checked, even in a bounds-checked loop." It recommends for-of or forEach.
- It offers `!` as the escape: "Basically saying "trust me I know what I'm doing"."
- "it might be noisy for a lot of code, so it is not automatically enabled by the strict flag."

S24. typescript-eslint, no-non-null-assertion (part of the strict config), https://typescript-eslint.io/rules/no-non-null-assertion/.
- "Using assertions to tell the type system new information is often a sign that code is not fully type-safe. It's generally better to structure program logic so that TypeScript understands when values may be nullable."
- When not to use it: projects still "transitioning to strictNullChecks."

S25. Rust book ch. 8.1, https://doc.rust-lang.org/book/ch08-01-vectors.html.
- The [] method "is best used when you want your program to crash if there's an attempt to access an element past the end of the vector."
- get "returns None without panicking. You would use this method if accessing an element beyond the range of the vector may happen occasionally under normal circumstances."
- Rust std docs: slice::get returns "None if out of bounds" (https://doc.rust-lang.org/std/primitive.slice.html); Index::index: "May panic if the index is out of bounds" (https://doc.rust-lang.org/std/ops/trait.Index.html).

S26. Clippy (same URL as S21).
- indexing_slicing (restriction): "To avoid implicit panics from indexing and slicing. There are "checked" alternatives which do not panic, and can be used with unwrap() to make an explicit panic when it is desired."
- unwrap_used: "It is better to handle the None or Err case, or at least call .expect(_) with a more helpful message."
- expect_used: "Usually it is better to handle the None or Err case."

== 6. Divergence at the edge ==

S27. Rust book ch. 9.3, "To panic! or Not to panic!", https://doc.rust-lang.org/book/ch09-03-to-panic-or-not-to-panic.html.
- "returning Result is a good default choice when you're defining a function that might fail."
- Panic is acceptable in "examples, prototype code, and tests."
- When you know more than the compiler: "it's perfectly acceptable to call expect and document the reason you think you'll never have an Err variant in the argument text."
- Bad state: "a bad state is when some assumption, guarantee, contract, or invariant has been broken". Panic is advised when that bad state "is something that is unexpected, as opposed to something that will likely happen occasionally."
- "when failure is expected, it's more appropriate to return a Result than to make a panic! call. Examples include a parser being given malformed data."
- "a contract violation always indicates a caller-side bug ... Contracts for a function, especially when a violation will cause a panic, should be explained in the API documentation."
- Prefer types: "if you have a type rather than an Option, your program expects to have something rather than nothing."

S28. Rust book ch. 12.3, "Separating Concerns in Binary Projects", https://doc.rust-lang.org/book/ch12-03-improving-error-handling-and-modularity.html.
- What stays in main: "Calling the command line parsing logic ... Setting up any other configuration ... Calling a run function in lib.rs ... Handling the error if run returns an error."
- "main.rs handles running the program and lib.rs handles all the logic."
- The worked example calls process::exit(1) only in main, after run returns Err.

S29. Effect v4 docs, "Running Effects", https://effect.website/docs/v4/getting-started/running-effects/. Quote: "It's advisable to use the run* functions closer to the "edge" of your program."

S30. Effect v4 docs, "Two Error Types", https://effect.website/docs/v4/error-management/two-error-types/.
- "Expected errors ... are part of normal program execution. Examples include invalid input, a missing record, or a rejected request."
- "Unexpected errors, also called defects ... Examples include failed assertions, impossible states, and bugs in third-party code. ... Defects usually should not be recovered from inside domain logic. At application boundaries, Effect.exit, Effect.catchDefect, or Effect.catchCause can be used to inspect or report them."

S31. Effect v4 docs, "Unexpected Errors", https://effect.website/docs/v4/error-management/unexpected-errors/.
- "Defects normally should be reported and allowed to terminate the affected fiber. Recover from them only at boundaries where continuing is explicitly safe."
- "Pass a string or, preferably, an Error with a useful message to Effect.die."

Also relevant to this section: Turner's loader and UnsafePerformIO escape hatch and his codata answer for operating systems (S4); the PureScript README on placing unsafePartial (S11); and the CLC guide's `error "<explain why impossible>"` (S8).

Unverified leads (not opened, not to be cited until read): the TAPL book text on divergence and ⊥ (p. 65 per Wikipedia); Joe Armstrong's 2003 thesis "Making reliable distributed systems in the presence of software errors" ("let it crash"); Jim Shore, "Fail Fast", IEEE Software 2004.

== Proposed rules for this part (one sentence each) ==

R1. In core code, every function returns a value of its declared result type for every value of its declared input type, and any way it can fail appears in that result type (S4 section 2, S11, S27).
R2. Every case analysis over a sum type, union or enum handles every constructor explicitly, and the compiler or linter verifies it (S4 RULE 1, S12, S13, S15, S18, S14).
R3. A wildcard, catch-all or default arm must not stand in for named variants of a closed type; the only permitted default is one whose body proves the value impossible, such as a `never` assignment or Match.exhaustive (S19, S20, S21, S14, S13).
R4. Core code does not call partial operations (head, tail, last, fromJust, !!, unwrap, expect, an unchecked index, the non-null `!`); it uses a pattern match, a total variant that returns Option or Maybe, or a type that rules out the bad case, such as NonEmpty (S5, S6, S8, S9, S24, S25, S26).
R5. Never check membership and then call the partial accessor; fuse the check and the access into one total operation (S9, S23 on bounds-checked loops).
R6. Prefer making the bad case unrepresentable in the type over handling it at run time (S4 on non-empty lists, S8, S27 "a type rather than an Option").
R7. Turn on the compiler and lint checks for these rules: noUncheckedIndexedAccess, switch-exhaustiveness-check with considerDefaultExhaustiveForUnions false, no-non-null-assertion, GHC -Wall plus -Wincomplete-patterns and x-partial, and Clippy's indexing_slicing, unwrap_used and wildcard_enum_match_arm (S7, S14, S21-S24, S26).
R8. A recursive function in core code recurses on a structurally smaller argument or on a stated, decreasing bound (S4 RULE 3).
R9. Expected failures (bad input, missing records, rejected requests) are returned as typed values, and divergence (panic, error, Effect.die, process exit) is reserved for broken invariants and bugs (S27, S30, S31).
R10. When a partial step cannot be avoided, its partiality is marked in the type or discharged at exactly the place that guarantees the invariant, with a message saying why the failing case cannot occur (S11, S8, S27).
R11. Process exit and recovery from defects happen only at the program's edge (main, the run* call, an explicit boundary handler), never inside core logic (S28, S29, S30, S31).

== Legitimate exceptions the sources accept ==

- Tests, examples and prototypes may panic or unwrap (S27).
- An invariant the type system cannot express, discharged in one place with a stated reason (S11, S8, S27). PureScript also names performance as a reason (S11).
- Cross-crate #[non_exhaustive] enums force a wildcard arm (S16). The rustc lint that restores explicit coverage (S17) is unstable.
- Data from outside the program can carry variants the local types do not know about, such as a newer server talking to an older client (S14 caveat). My reading, not a source's: such data should be decoded at the boundary instead of being caught by a default arm in core code.
- Continuing would be unsafe, or an external dependency returns an invalid state (S27).
- Productive non-termination: servers, event loops and streams are codata, judged by productivity rather than termination (S4 section 2.4, S1 on process calculi).
- The system loader and top-level runtime, where the type discipline must be escaped (S4 pp. 766-767).
- Resource-limit aborts (overflow, out of memory, time limits) cannot be ruled out by proof (S2).

== Where the sources disagree ==

1. Inventing a value to make a function total. Turner defines 0/0 = 0 and offers hd with a default argument (S4). The Haskell CLC guide (S8) and the HaskellWiki (S9) point to Maybe, NonEmpty or explicit matching instead. Turner's choice breaks the owner's "no silent normalization" rule.
2. Whether a non-exhaustive match is a bug. Maranget calls it an error (S12). The GHC guide says it "doesn't always indicate a bug" and leaves the warning off by default (S7).
3. Default arms. The TypeScript handbook puts the exhaustiveness check inside a `default` (S13). typescript-eslint calls a default on an exhaustive switch "dead code" and can report it, but also defends a redundant default when client and server versions can differ (S14). Rust requires a wildcard on foreign non_exhaustive enums (S16). Real World OCaml and Clippy warn against catch-alls (S19, S21).
4. Non-null `!`. The TypeScript 4.1 notes present `!` as the normal escape under noUncheckedIndexedAccess (S23). typescript-eslint's strict config forbids it (S24).
5. Indexing that can panic. The Rust book accepts [] when a crash is what you want (S25). Clippy's restriction group flags it (S26). TypeScript leaves noUncheckedIndexedAccess out of strict because it is noisy (S23).
6. unwrap versus expect. Clippy accepts expect as a fallback (S26). The Rust book allows expect only with a documented reason (S27). Neither allows a bare unwrap in finished code.
7. What "divergence" covers. Wikipedia (S1), Hoare's original (S2) and Turner's ⊥ (S4) include exceptional termination. Pierce's slides (S3) use "diverges" for non-termination only and call errors "stuck." The owner's sense matches S1, S2 and S4.
8. Wikipedia's own citations: the Hoare page number is wrong (it should be p. 579), and two sentences carry no citation (S1).

== Rulings on decisions the brief left open ==

- Divergence includes exceptions as well as non-termination (S1, S2, S4 ⊥). If wrong, rules about panics would need a different heading, but their content would not change.
- Turner's 0/0 = 0 and default-argument hd are rejected in favor of Option/Maybe or NonEmpty (S8, S9). If wrong, the skill forbids a pattern one authority endorses; cite the disagreement rather than hide it.
- A default arm is allowed only as a never-check or Match.exhaustive. With the linter, set considerDefaultExhaustiveForUnions false and leave allowDefaultCaseForExhaustiveSwitch at its default (true), so the handbook's never-check default still passes. If wrong, a stricter allowDefault false setup would reject handbook-style code; the cost is churn, not bugs.
- Open-world input from a newer peer is handled by decoding at the boundary, not by a default arm in core code. This is my reading; S14 shows a default arm instead. If wrong, a version-skew client crashes at the decoder instead of degrading in place.
- Termination (R8) is enforced in review only, since none of TypeScript, Haskell or PureScript checks it. If wrong, loops in core code pass every gate; the cost is undetected hangs.
- The `!` operator is banned outright in core code, following S24 over S23. If wrong, a few call sites need an explicit match instead; the cost is verbosity.
- Rust indexing in core code goes through get, with Clippy's indexing_slicing turned on. If wrong, some hot loops pay for an Option match; the cost is minor performance.
- Tests and examples are exempt from R4 and R9 (S27). If wrong, test code can hide partial calls that later get copied into core code.
- S17 is cited as unstable, so the skill does not require it. If wrong, cross-crate enums lose explicit coverage, which is the cost Rust accepts by design.
- The Maranget page numbers are from the preprint; the journal's pp. 387-421 is confirmed only as a range. If wrong, a pinpoint cite will be off; quote the section number instead.
