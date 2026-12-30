/-- The ids that are charged, for a receiver that never forgets an id. -/
def charged : List Nat → List Nat → List Nat
  | _, [] => []
  | seen, i :: rest =>
    if i ∈ seen then charged seen rest else i :: charged (i :: seen) rest

theorem not_mem_charged (i : Nat) (ids seen : List Nat) (h : i ∈ seen) :
    i ∉ charged seen ids := by
  induction ids generalizing seen with
  | nil => simp [charged]
  | cons j rest ih =>
    unfold charged
    split
    · exact ih seen h
    · rename_i hj
      intro hm
      cases hm with
      | head => exact hj h
      | tail _ hm => exact ih (j :: seen) (List.mem_cons_of_mem j h) hm

/-- S1. No id is charged twice. -/
theorem charged_once (ids seen : List Nat) : (charged seen ids).Nodup := by
  induction ids generalizing seen with
  | nil => simp [charged]
  | cons i rest ih =>
    unfold charged
    split
    · exact ih seen
    · exact List.nodup_cons.mpr
        ⟨not_mem_charged i rest (i :: seen) (List.mem_cons_self ..), ih (i :: seen)⟩

/-- The wait before a try, in tenths of a second, with a random part of 0 to 15. -/
def wait (attempt : Nat) (jitter : Fin 16) : Nat := 10 * 2 ^ attempt + jitter.val

/-- S2. The three waits end before the queue shows the message again, after 30 seconds. -/
theorem waits_fit : ∀ a b c : Fin 16, wait 1 a + wait 2 b + wait 3 c < 300 := by
  decide +kernel

/-- Example: two deliveries of message 7 are charged once. -/
example : charged [] [7, 8, 7] = [7, 8] := by decide
/-- Negative control: a list with a second charge is not a possible result. -/
example : charged [] [7, 8, 7] ≠ [7, 8, 7] := by decide
