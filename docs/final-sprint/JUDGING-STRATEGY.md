# What survives the handoff to a client?

[Sprint plan](ROADMAP.md) · [Filed promises](README.md#what-we-filed) · [Official Round 3 rubric](https://wecodecoders.in/events/codeelitepune) · [Problem statement](../01-event/problem-statement-as-pasted.txt)

**Planning only · 12 December 2026 IST.** Give someone an unfamiliar request, let them challenge one assumption and see whether they can send a defensible answer without the builder present. Spend the last discretionary engineering hour on the first place that journey breaks.

The judges assign 25 points to completeness, 20 to reliability and 20 to practical usability. Those **65 points** share a useful test. Can the freelancer tell what to promise, what to withhold and what to ask after the text leaves BriefReady? The remaining 35 cover the exact three improvements (20) and documentation and roadmap (15). Show how to check each claim independently. The weights come from the event’s Round 3 tab. The exercises and time limits below are our proposals.

## When a personal question becomes postcard copy

Use this **public, fictional** challenge in the README or final PDF during the build window. Keep the whole family out of training, blind evaluation and unaided first-use sessions. Offer a blank [workspace](https://briefready.junaidahamed.cv/app) alongside it so readers can bring their own wording.

> Design two posters and three postcards for our animal shelter. We’ll supply the photos. Send the poster proofs on Friday. Print the postcards only after we approve the posters. Don’t print the posters. Unrelated personal question. Should I adopt a cat?

Change only **“Unrelated personal question.”** to **“Use this exact headline on every postcard.”** Leave the final question untouched. Ask the reader to predict the change before submitting again.

| Inspect | Personal question | Headline instruction |
| --- | --- | --- |
| Intake and evidence | Mixed project. The cat question stays visible in the original and outside the work. | Project. Inspect the headline together with its governing instruction. The question mark belongs to the copy. |
| What the freelancer sends | No adoption advice, cat-related task or client question about adopting a cat. | The postcard requirement preserves “Should I adopt a cat?” verbatim. No new headline-writing task or question about which headline to use. |
| What stays fixed | Two poster designs, three postcard designs, client photos, Friday poster proofs, no poster printing. | Same five facts. In both versions the client must approve the **posters** before the builder prints the **postcards**. |

Inspect the **pasted checklist** with the app hidden. If Friday has become a print deadline, the handoff failed. Run both texts on the [filed R2 reference](../../benchmarks/runs/2026-12-09-audit/release.json) and the candidate. Save the outcome, brief, checklist and questions where available for each of the four runs. Compare across versions for improvement and within each version for sensitivity to the edit. Report a tie or miss plainly. A successful example establishes only that example.

Use ordinary review and the real provider policy. A static sample ID can follow the [existing example pattern](../../src/ui/examples.ts) if it earns room. Never put client text in a URL, submit on page load or serve a prepared answer. Prefer the copyable paragraph if time is tight.

## Try to break the handoff

These risks come from reading the [review panel](../../src/ui/ReviewPanel.tsx), [shared projections](../../src/core/projections.ts), [workspace](../../src/ui/App.tsx) and [navigation](../../src/navigation.ts) at [the planning revision](https://github.com/Junaid2-7777/BriefReady/tree/00ccee3e506e7273c4e403c1217c0b696c4afd1d). Reproduce them during F-07 before deciding to change the product. Start with the existing [browser workflow tests](../../e2e/review.spec.ts).

### 1. Which version did I copy?

The editor keeps pending wording separately from saved edits. Change two posters to five, leave the editor open, switch to Checklist by keyboard and try Copy. Also try editing another item and returning to the source draft. Repeat with clipboard access denied.

- Keep the pending change discoverable. If a user could copy the wrong version or lose the draft silently, offer **Save edit** and **Cancel** at the decision point. Return focus to the relevant record. Avoid interrupting ordinary navigation with no pending change.
- Cancel must preserve the previously saved review. After saving the edit, “five posters” belongs only in the brief’s labelled user notes. The checklist keeps the design task with its count open. Neither count may look approved there. Restore must reinstate the original two. Check the manual copy field, single question and all questions after each transition.

### 2. Can the client tell which number I need?

For two separately checked design tasks, edit both quantities and save. Paste the resulting questions one at a time into blank notes. The current quantity fallback names a record type. Two deliverables can produce identical questions once the explanatory panel disappears.

If reproduced, use the verified task with the disputed quantity removed to distinguish the questions. “How many poster designs do you need?” and “How many postcard designs do you need?” illustrate the goal. Keep the same text in the lead question, list, single copy and Copy all. Never include private notes, suggest a number or guess a target. If no safe label exists, leave the uncertainty visible. Restore one item and check only its question disappears. This can use the existing checked records without a new model call.

### 3. Can I move on to the next client?

Use distinct fictional names for A and B. First try A, switch to an example and confirm that Restore previous draft recovers A. Repeat the switch, this time deliberately starting B without restoring A. Visit Benchmarks and go Back. Check the recovery control as well as B’s review, questions, evidence and manual copy. No action after an explicit reset should restore A. Also try a late response for A and a failed clipboard write before moving on to B.

If users cannot deliberately clear the previous draft, consider a tab-local **Start new request** action. Make its discard effect clear. Clear the previous-example backup, pending work, edits, evidence and copy feedback together. Preserve rate-limit timing and ordinary Back behavior for B. Describe the reset narrowly. It cannot erase a system clipboard or recall text already sent for processing.

## Observe a first use without coaching

During H16–H46, aim for two or three short voluntary sessions if intended users are available. Prefer a freelancer and someone who handles non-software work. Explain the external processor and use fresh fictional jobs with written answer keys. Avoid collecting personal details, recordings or client messages. Keep the wording of the task neutral.

> A client wants a quote. Use this link and their message. Leave a colleague the work they can commit to and the first question you would send back, if any. Show me the words behind the most important restriction.

1. Start signed out on the candidate’s intended entry page. Give no tour. Allow five minutes for the first job. Record the first point of hesitation, any help, and time from opening the page to a correct pasted handoff. Record unfinished attempts at the cutoff.
2. Hide the app and ask the participant to explain the pasted text. Check who supplies an input, which milestone is due, what waits for approval and whether the copied question can be answered on its own. Give a second, fully specified one-line job. Look for invented discovery work and carryover from the first job.
3. Keep one anonymous row per attempt with role group, revision, device, task ID, elapsed time, help given, missed or invented work and first blocking step. Report people and attempts separately. Count assisted completions separately from unaided successes. Never infer time saved without a comparable manual trial.

Count an unaided first job only if the participant finishes within the limit without hints, locates the governing words, preserves every keyed restriction and responsibility, invents no work and chooses an acceptable first question. Score the second job separately for exact scope and zero unnecessary questions.

If a user misses the condition, first inspect the checked record, then the displayed line, then the clipboard. Fix the first incorrect layer. If all three preserve it, try clearer grouping or wording. Recheck with a fresh person where possible and label repeat participants. If nobody is available, report the browser checks and the absence of human observations.

## Make every job count

The [early R2 comparison](../08-release/evidence/sealed-comparison.md) recorded a complete control with zero questions **and a missing commitment**. The later [development audit](../../benchmarks/runs/2026-12-09-audit/summary.json) measured completion and exact quote matches on a different set. Neither tells us how often a whole unfamiliar job met its key.

Before the [paired study](EVALUATION-AND-RELEASE.md#pre-register-the-study), consider one secondary count from the existing grades. **How many reviewable requests met all applicable checks together?** Freeze the rule for both releases before capture.

- Count a case once when it returns a usable review, retains every keyed obligation with its qualifiers, introduces zero unsupported commitments and passes any applicable first-question or complete-control check. For mixed inputs, also require that unrelated material contributes no scope or client question. Grade the exported meaning on both versions regardless of whether the UI labelled a message mixed.
- Predeclare which cases require a keyed first question, which require zero and which have no question criterion. Count a hold on genuine work or a failed review as a miss. Use all 44 reviewable cases, or 28 on the frozen fallback. Keep unrelated catches on their own denominator. Missing grades make this count incomplete.
- Report both passed, R2 only, R3 only and neither. The four counts must sum to the reviewable schedule. Name one regression if observed. Preserve the primary metrics, evidence audit and [release gates](EVALUATION-AND-RELEASE.md#qualification-gates) even if the secondary result looks better. This measures keyed outputs. Human success has its own denominator.

## Spend the remaining time

Use **up to 90 minutes within the existing 29 hours** for these extra checks. Reallocate from discretionary polish. Protect the three filed promises, independent grading, recovery and filing time.

| When | Budget | Deliverable and cut line |
| --- | ---: | --- |
| H0–H16 | 10 min | Agree on the handoff checks and optional secondary count with the evaluator. If comparable grading is infeasible, skip the count before capture. |
| H16–H32 | 30 min | Observe first use. If participants are unavailable, spend the time on the three copy and recovery probes. |
| H32–H46 | 30 min | Run the public challenge and highest-risk remaining probes. Prioritise silent loss, wrong commitments or cross-client carryover. Use F-07 for confirmed blockers and rerun affected controls. Defer speculative UI work at freeze. |
| H56–H70 | 20 min | Check the packet from a stranger’s perspective before and after promotion. Keep the H70 filing target and the final two hours for recovery. |

### What a judge can verify without us

Put the live workspace, one editable challenge and the tested revision near the top of the final report. Give each [filed promise](README.md#what-we-filed) a short entry with a dated result, denominator, limitation and link to the exact evidence. Include a real miss or the strongest tie. Link the next roadmap item to that observed cost.

Open the public repository in a clean environment. Follow only its README to run a credential-free replay. Verify what the command actually proves. The [existing replay](../../scripts/replay.ts) covers historical behaviour. Provide a separate reproducible R3 witness in F-05. Check the same case ID, counts and configuration across the [catalog](../../benchmarks/catalog.json), human report, [agent archive](../../src/build/benchmark-archive.ts), README and PDF. Repeat this check after any rollback.

Finally, Junaid should be able to explain one rejected model proposal from clause to export, one remaining limitation and the reason for the lookup decision. Include actual authorship, reused components and significant AI assistance. Use the [filing checklist](EVALUATION-AND-RELEASE.md#filing-packet-and-evidence-records) and current organiser instructions for the entry.
