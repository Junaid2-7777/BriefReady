# Engineering lab

Use this track to earn technical depth the judge can inspect. Its first output is a record of **which layer caused an incorrect promise**. Its best product outcome is that the judge can add one sentence, see which interpretation became impossible and find the passage that ruled it out. Run compute and offline replay in parallel with the ordinary build. Keep one owner and one candidate revision for any change to the live path. [Build contract](build-contract.md) · [Experiment budget](adaption-experiments.md) · [Benchmark gates](benchmark-protocol.md)

| ID | Earliest milestone | Experiment | What earns its place |
|---|---|---|---|
| LAB-01 | R2-03 | Typed decisions and reverse evidence lookup | A checked record, its originating clause and all affected exports agree on actor, modality and phase. |
| LAB-02 | R2-03 | Generative tests with an independent answer key | A classifier cannot pass by memorising the published examples or repeating the proposed model status. |
| LAB-03 | R2-05 | Deliberately broken implementations of the checker | The suite detects each critical mistake and produces a small reproducible witness. |
| LAB-04 | R2-05 | Deterministic replay and component ablations | A judge can reproduce one prevented mistake from a distributable fixture, without a key or network call. |
| LAB-05 | R2-04, extended at R3-04 | Explain a decision change on screen | A first-time reviewer can identify the affected promise and its exact evidence after a source change or reply. |
| LAB-06 | R2-05, repeated at R3-05 | Independent reliability and usability challenges | The deployed app survives empty, slow and repeated use, and observations can change the release decision. |

## LAB-01 · Make evidence navigable in both directions

Give the checked review four kinds of reference: source span, scoped record, open decision and output line. Use ordinary typed objects and maps. Maintain indexes from a record to its supporting spans and from a span to the records/decisions that use it. Link a question to the deduplicated IDs of the work it affects. The source and the exported checklist must resolve to the same checked facts. Each index can be rebuilt from the in-memory review when it changes.

Use the booking phrase as a one-to-many test. The same words support a general booking capability and an unresolved after-Book decision. Selecting the phrase should expose both meanings. Selecting the payment exclusion should reveal its launch scope and why it belongs outside builder tasks. Keep keyboard access to the original record. Add reverse lookup to the public interface once it passes on unfamiliar text with repeated phrases. The verifier can use it earlier for audit and debugging.

## LAB-02 · Test promises against an independently constructed world

Build a small offline fixture generator during the build window. Give it a fixed seed and a **separate** oracle that starts from explicit facts. A renderer creates request wording from those facts. The expected answer comes from the original fact table. Sharing the production classifier's rules with the oracle defeats the test.

1. Cross three actions (confirm a booking, publish a page, send a receipt), two actors (staff, system), two phases (pilot, wider launch) and four modalities (required, excluded, conditional, undecided). This gives **48 scoped meanings**. For conditional records include the exact prerequisite. For undecided cases keep the entity mention distinct from any promise.
2. Render each meaning in three surface forms and place its decisive clause before or after an unrelated affirmative control. This gives **288 deterministic requests**. Pre-review the templates for grammatical and semantic fidelity. For example, a pilot-only restriction attaches to the specified action, while “the client supplies the logo” must survive in both orders. Report any dropped combinations and their reason.
3. Supply each input to the checker with a faithful candidate and plausible wrong candidates, including swapped actor, widened phase or a lost qualifier. Create wrong candidates only when the change alters meaning. Assert the faithful meaning survives or is marked unresolved as keyed. Assert each wrong meaning stays off the committed checklist. For each request also check its control survives unchanged.
4. Apply formatting transformations such as CRLF at the API boundary, curly quotes and a harmless emoji before the quote. Recompute expected offsets in the submitted source. Add a *separate* ambiguity test for a second occurrence in a different clause and explicitly key both referents. A second clause or a change from “might” to “must” can change meaning and needs its own oracle.
5. Minimise a failing synthetic input by removing unrelated clauses or simplifying wording one step at a time. Preserve the discrepancy *and* the oracle's expected commitment on every reduction. Save the smallest reproducer, seed, candidate, expected category, checked record and first diverging layer. Add one fixed regression beside the family generator.

The 288 inputs measure coverage over this explicit grammar. Count distinct meanings, surface forms and failure classes in separate columns. Keep these fixtures in the development split. Use the Adaption campaign to test naturally phrased synthetic inputs on real models, and the sealed comparison for claims about generalisation.

## LAB-03 · Prove that the tests catch plausible broken checkers

On an isolated test copy, introduce one behavioural change at a time. Run identical fixtures on the unmodified and modified checker. The unmodified build must pass the specific witness first. Keep every modified checker outside the deployment graph.

| Mutation | Witness the suite must detect |
|---|---|
| Accept a located substring without its surrounding clause | “Haven't decided whether” becomes a payment commitment. |
| Take the first matching occurrence | Repeated text in two different actors' clauses points to the wrong source. |
| Use normalised offsets in the original string | A whitespace collapse or earlier surrogate pair selects the wrong characters. |
| Remove a condition when exporting a Confirmed record | The product commits to sending receipts even when the stated prerequisite fails. |
| Treat any negative statement as a permanent exclusion | A launch-only restriction silently excludes a future phase. |
| Route every Confirmed record into builder tasks | A client-supplied asset becomes builder work. |
| Retain both hypotheticals after an explicit constraint | Instant confirmation survives the staff-only clause. |
| Reuse evidence after a stronger manual edit | A changed quantity claims evidence for the earlier value. |
| Accept a superseded network response | A late result for A replaces B's review or copied text. |
| R3 · Apply a reply to every open decision | A date answer silently closes an unresolved workflow choice. |

Predeclare the applicable rows and one dedicated assertion per row. Report `detected / applicable non-equivalent mutations`, the list of survivors and the denominator. Round 2 has nine listed behaviours and Round 3 adds the tenth. Target detection of every listed behaviour. If a mutation has no effect in this implementation, document why, replace it with a meaningful equivalent risk and retain the original as excluded. A surviving material mutation opens a regression issue. This tests the sensitivity of the suite, not the prevalence of production errors.

## LAB-04 · Ship one reproducible engineering result

Create a replay fixture from a fully synthetic, distributable input. Capture original text, unmodified candidate output, configuration hashes, checked evidence/decisions, ordered export projections and expected assertions. Include a second case that makes the full checker abstain or miss a fact. A clean checkout must run the fixture offline using the repository's documented test command. Label the replay visibly whenever it is shown beside live inference.

Replay the identical candidate under quote-only, clause-aware and full consistency logic. Compare at the **first divergent decision**, then inspect what a freelancer would actually copy. A defensible result is a case where a quote-only run exported payment as committed, a clause-aware run retained the unresolved decision and the unrelated explicit work survived. If no such result occurs on measured runs, keep the mechanism and report the observed tie. The benchmark protocol specifies the separate strong prompt-only challenger.

As the capstone, make the corrected and faulty behaviour inspectable through one short command plus one public live action. The test output should identify the source excerpt, the gate that changed the reading, actual output labels and invariant verdicts. Keep raw live user traffic out of fixtures. Demonstrate that a fresh paste at the deployed URL takes the live model path.

## LAB-05 · Give the judge a visible counterfactual

For R2, expose **Why this is open** on a sourced decision. Show the governing clause, what remains undecided, which checklist line it affects and one neutral question. If an interpretation conflicts with a constraint, an optional disclosure can say which constraint excluded it, with one-click evidence. The rejected interpretation must never be offered as a viable build or copied into scope. Support the same interaction on an unfamiliar input before polishing the booking case.

For the R2 judge demonstration, run the original message and the amended message through ordinary fresh submissions. Compare the two synthetic traces offline if a diff is needed. In R3, make the effect of a targeted reply visible **within the current session**. Show which question closed, which exports changed and which open decision remains. Compute the difference using record meaning, source and dependency; a new generated ID or reordering alone cannot count as a changed commitment. Only consider persistence after the event and after validating a genuine need.

Run a diagnostic of anchoring from the original idea tournament. Give two evaluators matched, fictional client intentions with a third valid answer outside the displayed pair. Alternate open question alone versus the same question with the optional examples. Ask each evaluator to supply the intended outcome freely. Count how often the answer is representable, how often an evaluator mistakenly treats an example as a commitment, and whether they can find the supporting clause. Label agent simulations, count real participants separately, record ordering effects and report single observations as cases. If examples steer users or obscure the question, put the open question first, collapse the illustrations and retest. [Selection rationale](../05-decisions-and-history/selection-rationale.md)

## LAB-06 · Compete against an independent reviewer

Give a fresh evaluator the deployed URL and the user's task only. Withhold the walkthrough, booking text, source tree and known issue list during first use. Capture the exact build, environment, completion time, first action that failed and what actually reached the clipboard. Use a separate technical reviewer to reproduce defects with the release revision. Keep automated browser observations, AI semantic judgments and human feedback separately labelled.

| Challenge | Evidence to collect | Decision |
|---|---|---|
| A sparse but complete microjob, then a vague project | Correct checklist and zero questions on one, justified questions on the other | A mandatory questionnaire or empty checklist fails real-world fit. |
| Ordinary unfamiliar request, slow response, then another paste | End-to-end wall time, retry behaviour, stale-state and copy checks | Route failures to the product state machine, provider or export layer before adjusting the prompt. |
| First keyboard-only review and mobile reflow | User reaches the original clause, edits a record, copies the first question and recovers focus | Restore navigability before polishing screenshots. |
| A realistic studio request with a quantity or language ambiguity | Reviewer identifies the open unit of work without multiplication into invented deliverables | Retain the specialist stress case as evidence that the general brief works outside software booking. |
| Same fictional case across weak and strong baselines | Blinded counts for unsupported and missed scope, first-question accuracy, completion, time and credits | Promote changes that survive the stronger challenger and preserve hard invariants. Bound any claim to the actual arms tested. |

The commercial comparator already advertises a client interview followed by an editable structured brief. Its published workflow is market context. The controlled comparison here uses runnable named arms. Any later commercial comparison needs matched input conditions, observed outputs and disclosure of the extra client answers an interview receives. [ReqBrief's published workflow](https://reqbrief.com/how-it-works)

## Promotion and stop rules

1. For a candidate improvement, write the intended rubric criterion, observed failure, proposed change, paired control, time cap and one expected observable difference. Run the cheapest discriminating offline witness before funding an inference batch. Use the Adaption gates for actual credit allocation and promotion.
2. Invest deeply in a mechanism that either prevents a material false promise, recovers an explicit obligation, resolves a high-impact decision, or makes one of those outcomes independently reproducible. Add a canary and inspect the full development controls before putting it on the judge URL.
3. Protect the independent comparison and release clock. A late discovery that invalidates a claim belongs in the release evidence even when time prevents a fix. Restore a working version if the candidate regresses the ordinary journey. Output the verdict `promote`, `keep_offline`, `revert` or `unmeasured` for each experiment with its evidence reference.
