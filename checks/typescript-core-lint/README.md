# TypeScript core lint check

The S09b1a check uses the five pinned lint dependencies without Effect.
It checks the default roots and a second project with different source,
test and tool directories. Both projects contain the same cases.

`run.sh` verifies the runtime inventory and consumer lock before
installation and imports the bundle in a consumer without Effect.
It checks the builder's options and matches each fixture's severity-2
reports and directive notices by whole message. Any extra or missing
diagnostic fails, including recursion diagnostics and parse errors.

The expected summary is 48 must-fail fixtures (74 reports and two
notices), 14 clean controls, 52 rejected option inputs and two accepted
configurations. `--deps DIR` reuses pinned dependencies from
`DIR/node_modules`. `--repo DIR` selects the producer bundle, anchors
and independent lock.

`test-run.sh` expects eight passing cases. It changes a generic message,
removes a validation check, adds an Effect import with refreshed hashes,
corrupts each new runtime module and rewrites a module and manifest
without refreshing the independent lock. The two clean cases use fresh
and reused dependencies.

This check covers the scope of the partial builder. The Effect overlay,
generic identity and native-operation rules, import graph enforcement
and release work belong to later slices.
