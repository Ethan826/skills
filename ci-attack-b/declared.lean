import Lean
-- check-axioms.sh puts the import of the module to be checked above this line.
open Lean Elab Command

/-- The places of the declared names in a command. Quoted syntax declares nothing. -/
partial def declaredNames (stx : Syntax) : Array Syntax :=
  if (`Lean.Parser).isPrefixOf stx.getKind && stx.getKind.toString.endsWith "quot" then #[]
  else
    let inner := stx.getArgs.foldl (fun found arg => found ++ declaredNames arg) #[]
    if stx.isOfKind ``Parser.Command.declId then inner.push stx[0] else inner

/-- Namespaces, sections, and `open` change what the parser accepts, so they are run. -/
def changesParsing (kind : Name) : Bool :=
  [``Parser.Command.namespace, ``Parser.Command.section, ``Parser.Command.end,
   ``Parser.Command.open].contains kind

/-- Is this a notation, macro, or elaborator that only its own file sees? The import does not bring it. -/
partial def isLocal (stx : Syntax) : Bool :=
  stx.isOfKind ``Parser.Term.«local» || stx.getArgs.any isLocal

def isLocalNotation (stx : Syntax) : Bool :=
  [``Parser.Command.notation, ``Parser.Command.mixfix, ``Parser.Command.syntax,
   ``Parser.Command.macro, ``Parser.Command.macro_rules,
   ``Parser.Command.elab, ``Parser.Command.elab_rules].contains stx.getKind && isLocal stx

/-- Define a local notation again, under a name that does not clash with the module's own.
If that fails, a later line does not parse, and the check fails. -/
def defineAgain (stx : Syntax) : CommandElabM Unit := do
  let here := (← getScope).currNamespace
  modifyScope fun scope => { scope with currNamespace := here ++ `declaredCheck }
  elabCommand stx
  modifyScope fun scope => { scope with currNamespace := here }
  modify fun s => { s with messages := {} }

#eval show CommandElabM Unit from do
  let env ← getEnv
  let some name ← IO.getEnv "DECLARED_MODULE" | throwError "DECLARED_MODULE is not set"
  let some path ← IO.getEnv "DECLARED_FILE" | throwError "DECLARED_FILE is not set"
  let moduleName := (name.splitOn ".").foldl Name.str .anonymous
  let some idx := env.getModuleIdx? moduleName | throwError "module not imported: {moduleName}"
  let mut places : Array (Nat × Nat) := #[]
  for n in env.header.moduleData[idx.toNat]!.constNames do
    if let some ranges ← findDeclarationRanges? n then
      places := places.push (ranges.selectionRange.pos.line, ranges.selectionRange.pos.column)
  let text ← IO.FS.readFile path
  let ctx := Parser.mkInputContext text path
  let (_, state0, log0) ← Parser.parseHeader ctx
  let mut state := state0
  let mut log := log0
  let mut count := 0
  let mut missing : Array String := #[]
  repeat
    let scope ← getScope
    let pmctx : Parser.ParserModuleContext :=
      { env := ← getEnv, options := scope.opts, currNamespace := scope.currNamespace, openDecls := scope.openDecls }
    let (stx, next, log') := Parser.parseCommand ctx pmctx state log
    state := next
    log := log'
    for name in declaredNames stx do
      if let some pos := name.getPos? then
        count := count + 1
        let at_ := ctx.fileMap.toPosition pos
        unless places.contains (at_.line, at_.column) do
          missing := missing.push s!"{at_.line}:{at_.column} {name.getId}"
    if stx.isOfKind ``Parser.Command.eoi then break
    if Parser.isTerminalCommand stx then throwError "the source goes on after a command that ends it, such as #exit: {path}"
    if changesParsing stx.getKind then elabCommand stx
    if isLocalNotation stx then defineAgain stx
  if log.hasErrors then throwError "the source does not parse outside its own build: {path}"
  unless missing.isEmpty do throwError "declared but not in the module: {missing}"
  IO.println s!"declared names found: {count}"
