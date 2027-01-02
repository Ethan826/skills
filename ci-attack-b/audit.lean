import Lean
open Lean System

/-! What do the proofs of a project rest on? This program reads the compiled
files themselves. It loads no syntax and runs no code of the project, so the
project cannot change what it says.

`lean --run audit.lean BUILD CORE REPORT MODULE...`, with LEAN_PATH as
`lake env` gives it. BUILD is the project's folder of compiled files, CORE is
Lean's own, and REPORT is the committed axioms report. It prints one line,
`dependency <module>`, for each module of a dependency that is imported. It
fails if a module of the project would be read from another place, or if
anything in the project, private names included, rests on `sorryAx` or on an
axiom that the report does not name. `propext`, `Classical.choice`, and
`Quot.sound` are Lean's standard ones, and need no mention. -/

/-- The data of a module, with its private part if it has one. -/
def readModule (olean : FilePath) : IO ModuleData := do
  let mut files := #[olean]
  for level in [OLeanLevel.server, OLeanLevel.private] do
    let file := level.adjustFileName olean
    if ← file.pathExists then files := files.push file
  let parts ← readModuleDataParts files
  let some (data, _) := parts.back? | throw <| IO.userError s!"no data in {olean}"
  return data

/-- The constants that a constant mentions. -/
def mentioned : ConstantInfo → Array Name
  | .axiomInfo v => v.type.getUsedConstants
  | .defnInfo v => v.type.getUsedConstants ++ v.value.getUsedConstants
  | .thmInfo v => v.type.getUsedConstants ++ v.value.getUsedConstants
  | .opaqueInfo v => v.type.getUsedConstants ++ v.value.getUsedConstants
  | .quotInfo v => v.type.getUsedConstants
  | .inductInfo v => v.type.getUsedConstants ++ v.ctors.toArray
  | .ctorInfo v => v.type.getUsedConstants.push v.induct
  | .recInfo v => v.type.getUsedConstants ++ v.all.toArray

def moduleName (text : String) : Name :=
  (text.splitOn ".").foldl Name.str .anonymous

/-- The words of the report, so that an axiom can be looked up in it. -/
def wordsOf (report : String) : Std.HashSet String :=
  let separated := report.map fun c => if "[],'\r\n\t".contains c then ' ' else c
  .ofList (separated.splitOn " ")

def main (args : List String) : IO UInt32 := do
  let build :: core :: report :: own := args | throw <| IO.userError "usage: BUILD CORE REPORT MODULE..."
  let build := (← IO.FS.realPath build).toString ++ FilePath.pathSeparator.toString
  let core := (← IO.FS.realPath core).toString ++ FilePath.pathSeparator.toString
  initSearchPath (← findSysroot)
  let named := wordsOf (← IO.FS.readFile report)
  let ownNames := own.map moduleName
  let ownSet : NameSet := ownNames.foldl (·.insert ·) {}
  let mut constants : Std.HashMap Name ConstantInfo := {}
  let mut roots : Array Name := #[]
  let mut seen : NameSet := {}
  let mut todo := ownNames.toArray
  while h : todo.size > 0 do
    let module := todo[todo.size - 1]
    todo := todo.pop
    if seen.contains module then continue
    seen := seen.insert module
    let file := (← IO.FS.realPath (← findOLean module)).toString
    let isOwn := ownSet.contains module
    if isOwn && !file.startsWith build then
      throw <| IO.userError s!"the module {module} of this project is read from {file}, which belongs to a dependency"
    if !isOwn && file.startsWith build then
      throw <| IO.userError s!"the compiled module {module} is not in the list of built modules"
    if !isOwn && !file.startsWith core then IO.println s!"dependency {module.toString (escape := false)}"
    let data ← readModule file
    for c in data.constants do constants := constants.insert c.name c
    if isOwn then roots := roots ++ data.constNames
    for i in data.imports do todo := todo.push i.module
  let mut visited : NameSet := {}
  let mut bad := false
  for root in roots do
    let mut stack := #[root]
    while h : stack.size > 0 do
      let name := stack[stack.size - 1]
      stack := stack.pop
      if visited.contains name then continue
      visited := visited.insert name
      let some info := constants[name]? | continue
      if info matches .axiomInfo _ then
        let standard := [``propext, ``Classical.choice, ``Quot.sound].contains name
        if name == ``sorryAx || !(standard || named.contains name.toString) then
          bad := true
          IO.eprintln s!"{root} rests on {name}, which the committed report does not allow"
      for next in mentioned info do
        unless visited.contains next do stack := stack.push next
  return if bad then 1 else 0
