# BriefReady competition roadmap

**Round 3 handoff · 12 December 2026 IST.** Use the [final sprint plan](../final-sprint/README.md) and its [task roadmap](../final-sprint/ROADMAP.md) for the three improvements actually filed in Round 2. The dispatcher and extension schedule below preserve the earlier plan. They remain useful as historical context and for inherited product and verification requirements.

**Mission.** Win CodeElitePune with a product a judge can challenge on their own text. Optimise for the moment before a freelancer quotes a job. Let a judge add “Only staff can confirm a place”, watch instant reservation disappear from the possible builds, and find the new staff-only constraint in the export. The capacity, photo ownership and launch payment exclusion should still trace to their original clauses.

**Starting state · 7 December 2026, IST.** The organiser confirmed that Crashout and its sole participant, Junaid Ahamed, qualified for Round 2. The live website is due **10 December at 10:00 IST**. Junaid files one team entry at the link posted in the official group. Every submitted link must open signed out. Product implementation, live inference, comparative performance, user outcomes and Round 3 admission still require their own evidence. The current owner-reported Adaption budget is **US$2,700**. [Selection notice record](../06-sources-and-resources/sources-and-evidence.md#r2-selection-notice) · [Event playbook](event-playbook.md) · [Credit plan](adaption-experiments.md)

## Start here on every agent handoff

From the repository root, run these read-only commands with Python 3.10+.

```powershell
python docs/07-execution/next_task.py --validate
python docs/07-execution/next_task.py
```

1. Load the current official notice and actual revision. The dispatcher already has the verified Round 2 entry reference. During that window an empty progress record starts at `R2-01`, with `R2-02` available in parallel. For Round 3 it returns `verify_entry` until you have the required selection and seat evidence. Pass private progress using `--state PATH`. For a clock simulation use `--at 2026-12-07T11:00:00+05:30`.
2. Read the first actionable task in [execution-plan.json](execution-plan.json) and its `read` files. The dispatcher also returns independent work ready to run. Assign parallel research, tests or a clean-context evaluator to separate agents. Junaid remains the sole entrant. Keep sealed cases out of the implementing agent's context.
3. Follow `execute`, run the normal product entry point, evaluate every `accept` condition and retain the requested `evidence`. Record a task under `completed` only after its stated exit is evidenced. Keep partial work and negative results in the run log. On failure, follow `recover` and continue any independent lane. A pending provider does not prevent building the checker against explicit synthetic fixtures.
4. On return, report `task_id`, `revision`, `outcome`, `evidence_refs`, `remaining_risk` and `next_action`. Use `passed`, `failed`, `blocked` or `limited` for the outcome. A study task can pass by documenting genuinely unavailable evidence when its acceptance clause permits that. Publish only claims supported by the actual evidence.

Empty private state is valid JSON. Add an entry only when the corresponding organiser evidence exists. Under `entry`, map a round ID to its private evidence locator. Under `completed`, map a task ID to an array of nonempty proof locators. The command checks the shape and dependencies. The executor checks that each proof says what the record claims.

```json
{"entry": {}, "completed": {}}
```

## Optimise against the actual judging decision

**Round 2 places 55 of 100 points on the operating workflow and technical reliability.** The first worthwhile demo is a judge pasting an unfamiliar request and making it all the way to a defensible, edited checklist. **Round 3 gives 20 points specifically to the three improvements actually declared at R2.** Preserve a working before-state for each. A better-looking final screen cannot retrospectively demonstrate a technical improvement without the old behaviour or equivalent evidence. Each round uses its own scorecard. [Organiser's published rounds](https://wecodecoders.in/events/codeelitepune) · [Full criterion-to-proof crosswalk](event-playbook.md)

| Competitive claim | Test that could disprove it | Evidence worth showing |
|---|---|---|
| BriefReady understands the difference between naming a feature and specifying it. | Add an authority constraint to an open booking request. Check the hypothetical builds, the copied commitments and the other four facts. | Original and amended live results, highlighted clause and a semantic diff that names exactly what changed. |
| The evidence checker contributes value beyond a strong prompt. | Feed the same model output to the full, quote-only and clause-aware pipelines. Compare against a strong prompt-only challenger and the proposal's conventional baseline. | Paired unsupported-promise **and** missed-requirement counts, at least one prevented failure where observed, and the strongest challenger win or tie. |
| The question helps the freelancer progress the job. | Ask a first-time evaluator to identify what they can quote and what to ask first on a new request. Give a clear microjob as a control. | First-question accuracy, neutral phrasing, zero unnecessary questions on the complete control, and actual unaided task outcomes by evaluator type. |
| The improvement survives normal use. | Repeat after an interrupted review, stronger edit, fresh tab, unrelated second request and narrow-screen copy. | Versioned UI checks, failure denominators, first-attempt success, end-to-end latency and a clean-browser reproduction. |
| The final three features change real decisions. | Reverse who spoke, vary what work is blocked, then give one partial reply. Compare the two submitted versions. | Three independently reproducible before/after results against the filed declarations, each with a near-miss control. |

**Predeclared stretch target for a decisive result.** On the frozen same-model comparison, target at least a 50% reduction in distinct unsupported commitments, zero material unsupported product promises, no increase in missed explicit commitments, and a neutral keyed first question on at least 75% of eligible cases. Require complete runs, passing clear controls and valid evidence for every Confirmed record. Also publish the proposal’s literal measure of affected brief/checklist lines. One unsupported promise repeated across both exports counts once as a distinct promise and can affect two lines. Report both verdicts when they differ. Use the percentage headline only if the baseline emits at least four distinct unsupported promises across two or more families. Otherwise use the absolute counts. Recalculate with each family removed and disclose any reversal. The strong prompt-only development challenger gets its own labelled result. If both arms emit zero unsupported promises, report 0 for both arms on that cohort and test independent near-miss controls. Keep these targets distinct from the measured result and the judges' eventual score.

### Spend the next engineering hour

Maintain one private scorecard row per *official* criterion. Rate the available evidence on a four-level internal scale: **0** absent, **1** isolated prototype or authored fixture, **2** integrated and reproducible on the candidate, **3** independently reproducible from the release links or packet. Choose a level for the criterion as a whole. A passing screenshot for one feature cannot lift an incomplete workflow to level 3.

Calculate `coverage = sum(official_weight × evidence_level / 3)` separately for each round. Use `gain_per_hour = sum(weight × expected_level_gain / 3) / builder_focus_hours` to order discretionary work. For example, raising R2's 30-point workflow from local-only to reproducible on the public build adds 10 internal coverage units. If it takes two focused hours, that is 5 units/hour. Recheck the level after the work. These units measure evidence coverage. Judges award the actual points and competing entries are unobserved.

The following take precedence over that arithmetic: inability to complete the main path, a material invented promise in a critical regression, inaccessible links, exposure of a credential, and a missing round submission component. When two interventions have similar value, choose the one the judge can challenge on an unfamiliar input. Save the last passing release before trying a more ambitious runtime configuration.

## Execution map

Elapsed hours start at the organiser's opening time, even for a late start. Estimates in the JSON allocate **28.5 focused builder hours in R2** and **25.5 in R3** inside the respective 72-hour windows. Use unattended machine time for generative tests, repeated inference and replay. These blocks are internal targets. When the current work finishes early, the dispatcher can return `ready_early` for the next dependency-ready task within the open round. Re-estimate from actual throughput at every checkpoint.

| Block | R2 · 7 Dec 10:00 to 10 Dec 10:00 IST | R3 · 13 Dec 23:59 to 16 Dec 23:59 IST |
|---|---|---|
| Establish the baseline | H0–8 deploy the live slice. Start independent case custody in parallel, targeting completion by H40. | H0–6 reproduce the exact submitted R2 release and filed declarations. |
| Build the differentiators | H8–24 implement evidence checks. H24–40 complete edits, four copy actions, ranked questions and Two Possible Builds. | H6–20 handle conflict. H20–32 improve ranking across decisions. H32–46 attach a reply with its own source and scoped effects. |
| Measure and challenge | H40–56 run development, mutation, model and reliability challenges, then lock the model and release configuration. | H46–58 replay the entire inherited workflow, fresh cases, failure paths and the three final deltas. |
| Prepare the proof | H56–68 run the sealed comparison and rehearse/package the release in parallel. Record positive, negative and unavailable results. | H58–68 verify independent use, prepare the final PDF and link every improvement to a repeatable before/after. |
| Preserve and submit | H68–72 freeze, verify and file using the round-specific route. Internal filing target is H71. | H68–72 freeze, verify and file the final release. Internal filing target is H71. |

**Late-start rule.** Calculate hours remaining before starting a model search. If the H40 workflow is incomplete, concentrate the product lane on one working provider, one checked record model, complete copy/edit controls and recovery. Run high-volume experiments only when separate capacity and measured throughput fit before lock. At H56 use the strongest qualified version and document gaps. At H68 the dispatcher returns release mode even with unresolved experiments. Restore the last working release if needed. Use the appropriate proof and instructions before claiming actual filing.

## Route by decision

| Need | Canonical artifact |
|---|---|
| Select the next runnable task, read dependencies, acceptance, evidence and failure recovery | [Execution plan](execution-plan.json) · [Read-only dispatcher](next_task.py) |
| Implement the single-paste review, truthful edits, source offsets and all ten proposal features | [Build contract](build-contract.md) |
| Overengineer evidence, falsify the checker, replay claims offline and design a visible counterfactual | [Six engineering lab tracks](engineering-lab.md) |
| Choose the production extractor and allocate the sponsor pool | [Adaption experiments and native-credit ledger](adaption-experiments.md) |
| Compare models, product logic, reliability and independent use | [Benchmark protocol and scoring command](benchmark-protocol.md) · [Public development cases](benchmark-cases.json) · [Grade schema](benchmark-observation.schema.json) · [Offline scorer](benchmark-score.py) |
| Rehearse, check every official rubric row, assemble the PDFs, preserve the declarations and file | [Event and submission playbook](event-playbook.md) |
| Resolve an ambiguity in what was originally promised | [Archive index and source precedence](../README.md) · [Page-matched proposal](../02-round-1-proposal/BriefReady_Round1_Crashout.md) |

## Evidence hierarchy and post-event decisions

The organiser's detailed statement governs the task, current stage communications govern eligibility and deadlines, and the original PDF governs what Crashout proposed. The paper ranking of 100 directions explains the counterfactual demo, neutral questions, microjob control and why multi-model agreement cannot certify evidence. The Claude generation prompt describes proposal production. Its mockups and layout instructions never established working features. The industry survey supplies background on requirements work. Only actual product runs can establish BriefReady results. [Event sources](../01-event/rounds-and-rules.md) · [Decision trail](../05-decisions-and-history/README.md) · [Evidence register](../06-sources-and-resources/sources-and-evidence.md)

After final filing, preserve the tested release and record actual organiser outcomes when received. Advance persistent revision history only if observations show users return with replies and there is a consent, storage and deletion design. Advance one mixed-language flow only with an agreed language pair, fluent independent evaluators and a paired test for quote alignment, hedges and exclusions. Promote whichever solves the better-evidenced user problem. [Proposal future scope](../02-round-1-proposal/BriefReady_Round1_Crashout.md#future)
