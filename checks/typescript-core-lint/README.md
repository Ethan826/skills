# TypeScript core lint check

The check uses the five pinned lint dependencies without Effect.
It checks the default roots and a second project with different source,
test and tool directories. Both projects contain the same cases.

`run.sh` verifies the runtime inventory and consumer lock before
installation and imports the bundle in a consumer without Effect.
It checks the builder's options and matches each fixture's severity-2
reports and directive notices by whole message. Reports for the new
value rules and directive notices also match by line. Any extra or missing
diagnostic fails, including recursion diagnostics and parse errors.

The two layouts cover the generic value rules in core, other source layers,
vocabulary modules, tools and tests. Separate projects check each definition
shape and its scope. Before linting, the check compiles the valid definitions
and their uses with `tsc --noEmit`.

The expected summary is 84 must-fail fixtures (319 reports and two
notices), 21 clean controls, 60 rejected option inputs and two accepted
configurations. `--deps DIR` reuses pinned dependencies from
`DIR/node_modules`. `--repo DIR` selects the producer bundle, anchors
and independent lock.

`test-run.sh` expects 36 passing cases. It changes a generic message,
removes a validation check, adds an Effect import with refreshed hashes,
corrupts each new runtime module and rewrites a module and manifest
without refreshing the independent lock. It also disables value detection
branches, type distinctions and vocabulary coverage and plants a type error
in the replacement project. The two clean cases use fresh and reused
dependencies.

This check covers the scope of the partial builder. The Effect overlay,
remaining generic native-operation rules, import graph enforcement and
release work belong to later slices.
