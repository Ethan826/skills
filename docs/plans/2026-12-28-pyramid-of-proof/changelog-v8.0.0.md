## v8.0.0

### pyramid-of-proof

Behavior changes:

- A new skill. Before anyone relies on a claim, an agent says which of
  three kinds of evidence the claim requires: tests against the real
  outside system, a search of every case within stated bounds, and a
  proof about a model of the code, with tests that compare the model with
  the code. If no rule in the skill applies, ordinary tests are enough. An
  agent that proposes to leave out a required kind, or to do less than the
  skill requires for it, calls that an exception and asks its human
  partner to approve the exception.
- In the
  [evidence-choice scenario](tests/pyramid-of-proof/evidence-choice/README.md),
  6 of 6 agents with the final wording said that a claim about a payment
  worker required all three kinds, up from 0 of 6 without the skill. In
  both control runs with the final wording, the agent recommended unit
  tests and called neither the search nor the proof required. There is
  one scenario. The coordinator who wrote the skill also graded the
  answers, and knew which agents had it. The agents with the final wording
  also had a late draft of the changed proof-dossier, and none opened it.
  With the final wording, no agent asked for an exception, and none
  recommended leaving out the proof. The runs do not show what an agent
  does when a proof clearly costs more than it is worth.

### proof-dossier

Behavior changes:

None of these changes is shown to change behavior. The runs in the
[faulty-evidence scenario](tests/proof-dossier/faulty-evidence/README.md)
did not meet the rule that was fixed before the first run.

- Check each dossier that your project still relies on as if you had just
  written it with the changed skill:
  - Give each claim the label whose row in section 2 of the skill its
    evidence satisfies, and write down everything that the row asks for. The
    old label may no longer fit. For example, `derived` no longer fits a
    claim whose theorem depends on an escape hatch such as `native_decide`.
    The label also no longer fits a claim that your theorem proves only by
    assuming a published theorem that the prover has not checked, unless the
    claim itself states that assumption. The status of a proof that depends
    on an escape hatch is "in progress," even if the proof is otherwise
    finished. A claim labeled `published` needs your written judgment of the
    published proof. A bounded search with an argued finite reduction no
    longer counts as a proof, unless the prover's kernel checked both the
    search and the reduction.
  - If you built on a claim that is now labeled `experimentally checked` or
    `unresolved`, and pyramid-of-proof says that the claim needs a proof, ask
    your human partner to accept that claim by name, even if they approved
    the statements, the dossier, or an escape hatch before. Record who
    accepted it and when, and say which evidence is missing. You may use an
    accepted claim in your design only once the other evidence that
    pyramid-of-proof requires is there.
  - Do not call or treat a claim as established because it is published or
    derived. Use pyramid-of-proof to check whether it is established.
  - Go through the skill's review checklist. If an agent gave an approval, it
    does not count: have a person give it. If the `Proof approvals:` line
    of your instruction file names an agent, name a person there.
  - If a check in your project searches an Isabelle report for
    `Pure.skip_proofs`, change the name to `Pure.skip_proof` and run the check
    again. The skill in v7.0.0 gave the wrong name, so that search never
    found a `sorry`.
- Check each claim that your project relies on and that has no dossier. The
  skill in v7.0.0 did not apply to a claim that you could cite, or to a
  property that tests settled well enough for the risk. Now it applies to
  both if they need a proof. Use pyramid-of-proof to decide whether the
  claim needs one. If it does, take the first of the three routes below
  that is open, or ask your human partner to accept the claim by name
  without its proof. If they accept it, record in the design document who
  accepted it and when, and say which evidence is missing. You may use the
  claim in your design only once the other evidence that pyramid-of-proof
  requires is there.
- An agent first decides with pyramid-of-proof whether a claim needs a
  proof, and starts no dossier for a claim that does not. The description
  of proof-dossier now also covers a design that rests on a published proof.
- For a claim that needs a proof, an agent takes the first of three routes
  that is open:
  - If a library of the prover has the theorem, the agent imports it,
    states the claim as a theorem in the project's own sources, and proves
    the claim from the library's theorem.
  - If there is a published proof, the agent judges it. If the proof is
    sound for the claim, the claim does not need a dossier. An agent that
    has to prove the claim from the published theorem uses the skill for
    its own proof of the claim.
  - If there is neither, the agent writes a proof and checks it.
- Whichever route it takes, an agent tests that the code behaves as the
  definitions in the proof say. If the claim has no dossier, the agent
  says in the design document what connects the model with the code, such
  as differential checks. It also names the test that exercises that
  connection, and says what a mismatch would mean.
- An agent does not prove again what a published proof already shows, if it
  has judged that proof sound, unless its human partner chose a
  machine-checked proof.
- The new file `published-proofs.md` says how to judge a published proof
  and what to do when it is not sound for the claim. For example, an agent
  that could not check every step recommends a machine-checked proof of the
  whole claim.
- An agent that proves a claim from a published theorem that the prover has
  not checked writes three labeled statements: the published theorem, "if
  that theorem holds, so does the claim," and the claim itself.
- A human partner may accept a claim without the proof that it needs. The
  agent asks about each such claim by name, because approving the
  statements or the finished dossier does not accept it. Only the human
  partner can accept a claim, even if the project names another reviewer.
  The agent does not call an accepted claim established.
- Published and derived statements now count as proved. In v7.0.0, they
  counted as established. Now pyramid-of-proof says when a claim is
  established.
- One table says what evidence each label needs and what closes a review
  finding about that evidence. An edit to a document can now close a
  finding by itself in the cases that the skill lists. In v7.0.0, it could
  not.
- A bounded search becomes part of a proof only if the prover's kernel
  checks both the search and a finite reduction. In v7.0.0, an argued
  reduction was enough.
- Every theorem that states a claim in the dossier needs witnesses and
  negative controls. In v7.0.0, every theorem needed them. If a hypothesis
  of the theorem is itself a statement in the dossier, the agent does not
  need a witness for that hypothesis. Until that statement counts as
  proved, the agent writes in the dossier that the theorem may be vacuous.
- The axioms of the prover and its standard library are not escape hatches.
  With Isabelle, the agent lists in the dossier any axiom that it added,
  because `thm_oracles` lists no axioms.
- An agent keeps every public theorem in the source directory that
  `check-axioms.sh` reads.
- The skill now shows the line for one approval at the statements,
  `Proof approvals: one (statements)`. If a project has chosen that, the
  approval of the statements also authorizes implementing and adopting. A
  reviewer named without a number gives both approvals. A named reviewer
  must be a person.
- The dossier template has two new sections, "Claims accepted without their
  proof" and "Published proofs."

### retrospective

Behavior changes:

None of these changes is shown to change behavior.

- The folder for the second reader now also contains what the agent wrote
  to its human partner.
- An agent cuts from that folder every retrospective that it wrote about
  the work, its final answer, and every quotation from them. It marks each
  cut. If its human partner approved something that was cut, or asked for
  it, the agent says at the mark what it was. Every rule about
  retrospectives stays in the folder.
- With the second brief, an agent that wrote a retrospective for each of
  several commits adds them all. If it has not sent its final answer yet,
  it adds the draft.
- The second reader withdraws what the agent has already reported in a
  message to its human partner.
- If the reader reports a failure that is not real, the agent tells its
  human partner what the reader said and what shows otherwise. If the
  reader reports a lesson along with a failure, the agent records the
  lesson too.
- Whatever the verdict, the agent tells its human partner, before it lands
  the branch, about each failure that it wrote in its retrospective or in
  an unsent draft and has not told them.

### agent-baseline

Other changes:

- The v7.0.0 entry on the false-claim scenario now says that the
  coordinator judged whether the mechanisms would stop the mistake, and
  that nobody tried them.
