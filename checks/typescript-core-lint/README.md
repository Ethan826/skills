# TypeScript core lint check

The generic check uses five pinned lint dependencies without Effect.
It checks the default roots and a second layout with different source,
test and tool directories. Both layouts contain the same cases.
The mixed project installs its own pinned dependencies, including Effect.

`run.sh` verifies the runtime inventory and consumer lock before
installation and imports the bundle in a consumer without Effect.
It checks the builder's options and matches each fixture's severity-2
reports and directive notices by whole message. The value and interop
rules, eval, equality and directive notices also match by line.
Any extra or missing diagnostic fails.

The two layouts cover the generic value and interop rules in core, other
source layers, vocabulary modules, tools, tests and foreign modules.
Foreign module fixtures compare permitted operations with an unlisted
neighbor and exercise the rules that still apply. Ambient declarations
provide test imports without a package. A separate project includes the DOM
library for URLSearchParams. Other projects check each definition shape
and its scope. Before linting, the check compiles the valid definitions
and their uses with `tsc --noEmit`.

The mixed project checks Effect roots in a layer and in tools, the Effect
import boundary, the recommendations inside and outside roots, and every
listed form of program run. One fixture beside the ESLint config checks
the Effect import and run rules outside declared roots. The entry fixtures
cover direct calls, both single-step pipe starts, a second start, and
runner references in arguments and initializers. The entry diagnostics
cover missing exports, aliases, re-exports, types and declarations without
initializers. A second config checks the Promise main and the
managed-runtime helper together as two entries.
The mixed project checks dependency pins and runs `tsc --noEmit` before
lint. Its reports all match by line.

The pinned `ok` summary in [test-run.sh](test-run.sh) lists the fixture
counts for both projects. `--deps DIR` and `--mixed-deps DIR` reuse the
respective `DIR/node_modules` installs.
`--repo DIR` selects the producer bundle, anchors and independent lock.

Run `checks/typescript-core-lint/test-run.sh --part 0/4` from the
repository root to run cases whose numbers are divisible by four.
Omit `--part` to run every case. GitHub Actions runs all four parts
with `CI` unset and again with `CI=true`.

`test-run.sh` changes a generic message,
removes a validation check, adds an Effect import with refreshed hashes,
corrupts each new runtime module and rewrites a module and manifest
without refreshing the independent lock. It also disables value detection
branches, type distinctions and vocabulary coverage and plants a type error
in the replacement project. Interop mutants cover receiver families,
base types, library declarations, promise chain methods, equality, eval,
test modifiers, the test options callback condition and the conditions for
forwarding lambdas. The index mutant now matches the write guard, and the
vocabulary-values mutant still targets
the vocabulary block after the addition of the foreign module block.
It also plants a call-on-call ban inside Effect roots, removes the
type reference target lookup, limits runner detection to callees and
verifies that the digest check covers the runtime rule file. The two
clean cases use fresh and reused dependencies in both projects.

The base-type mutant now removes the lookup on the reference target.
The Effect suite's `literals-record-values-allowed` mutant now plants
its change in the shared selectors. Both retain their original
expected failures.
