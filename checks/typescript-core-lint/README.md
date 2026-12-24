# TypeScript core lint check

The check uses the five pinned lint dependencies without Effect.
It checks the default roots and a second project with different source,
test and tool directories. Both projects contain the same cases.

`run.sh` verifies the runtime inventory and consumer lock before
installation and imports the bundle in a consumer without Effect.
It checks the builder's options and matches each fixture's severity-2
reports and directive notices by whole message. Reports for the value and
interop rules, eval, equality and directive notices also match by line. Any extra or missing
diagnostic fails, including recursion diagnostics and parse errors.

The two layouts cover the generic value and interop rules in core, other
source layers, vocabulary modules, tools, tests and foreign modules.
Foreign module fixtures compare permitted operations with an unlisted
neighbor and exercise the rules that still apply. Ambient declarations
provide test imports without a package. A separate project includes the DOM
library for URLSearchParams. Other projects check each definition shape
and its scope. Before linting, the check compiles the valid definitions
and their uses with `tsc --noEmit`.

The expected summary is 114 must-fail fixtures (585 reports and two
notices), 33 clean controls, 73 rejected option inputs and three accepted
configurations. `--deps DIR` reuses pinned dependencies from
`DIR/node_modules`. `--repo DIR` selects the producer bundle, anchors
and independent lock.

`test-run.sh` expects 78 passing cases. It changes a generic message,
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
The two clean cases use fresh and reused dependencies.

This check covers the scope of the partial builder. Effect roots, entry
points, import graph enforcement and release work belong to later slices.
