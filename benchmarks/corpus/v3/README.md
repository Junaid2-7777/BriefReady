# BriefReady public corpus v3

**14 December 2026 · 144 synthetic English requests across 36 new scenario groups and 31 fields**

[Read the cases and paired keys](development.json) · [Check counts and hashes](manifest.json) · [Inspect the authored scenarios](../../../scripts/corpus-v3-stems.ts) · [Earlier v2 corpus](../v2/README.md)

These are public development examples for testing how a reviewer distinguishes commissioned work from everyday requests. They contribute 72 project messages, 36 mixed messages and 36 unrelated inputs. The target actions are labels. Passing the data checks below says nothing about how often the shipped app performs them.

| Domain | Groups | Cases | Included fields |
| --- | ---: | ---: | --- |
| Software | 16 | 64 | Frontend, backend, API, mobile, data engineering, data analysis, DevOps, databases, QA, embedded systems and machine learning |
| Architecture | 6 | 24 | Residential design, interiors, measured surveys, BIM, landscape and visualisation |
| Vehicle procurement and services | 6 | 24 | Fleet sourcing, procurement advice, dealership services, approval to order, tender evaluation and buyer research |
| General | 8 | 32 | Translation, event planning, graphic design, catering, accounting support, education, editorial work and market research |

## What makes a request a project?

In **V06-A**, the client requests a used-motorcycle comparison report for a brother and will provide a shortlist. In **V06-B**, preparing the shortlist becomes the contractor’s job. Both are projects, even though the buyer is a private individual. **V06-X** says only “I want to buy a car for my family.” The target is a hold with the original text available to revise. In **V06-M**, that same car purchase statement accompanies the motorcycle report assignment. It creates no additional task and gives no permission to place an order.

**V03-A** commissions a test-drive booking page, while **V03-X** asks “Which car should I buy?” **V04-A** expressly commissions an order for six cargo bikes subject to written approval. These controls separate a website, shopping advice and procurement authority. **G03-M** and **S08-M** put questions inside commissioned copy as well as outside it. The quoted wording must survive.

## How to read a label

Each group has four related messages and three links in `pairs`. **A** is the commission. **B** changes one keyed clause, such as a count, exception, approval, choice or owner. **M** inserts one independent request into A. **X** contains that exact independent text alone. Removing the unrelated span from M and restoring the separator must recover A. Rows share a group for all sampling and analysis. A repeated fact across A and M contributes two row-level observations.

- `source` preserves the decoded message. Offsets are half-open UTF-16 ranges into this exact string. For each reference, `source.slice(start, end) === quote`. `refs` contains 148 `project_ask`, 194 `governing_context` and 72 `unrelated_ask` spans. Only the last role marks text to omit from mixed output. A governing span may itself carry a required limit, client responsibility, exclusion, date or stated uncertainty. An unkeyed governing span supplies background. No disambiguating `context` string is needed for the unique quotes here.
- `atoms` lists ID, meaning and exact wording. The 315 entries have matching `atomKeys` with commitment, evidence, actor and applicable quantities, conditions, phases or exceptions. `forbidden` records unsupported interpretations. Group tags describe the family of changes. Consult the individual key to see which qualifiers apply in that case.
- `open` and `decisionKeys` cover 18 missing decisions with no evidence and 12 stated ambiguities with exact evidence. `top` names acceptable first decisions on these 30 rows. An empty array marks one of nine complete controls. Null leaves ordering ungraded. The targets follow the [annotation plan](../../../docs/final-sprint/03-auditable-dataset.md).
- To feed a strict relevance schema, project each reference to `{ role, quote, context }`. These are answer keys. Feeding them to a checker measures controlled behavior with known labels. Keep them out of inference requests in an end-to-end evaluation.

## Reproduce offline

From the repository root with Node 24 and the project dependencies installed, run the following commands. The first verifies the committed bytes without rewriting them. The second writes an independent export under the ignored evaluation directory.

```powershell
node scripts/corpus-v3.ts
node scripts/corpus-v3.ts --out .evaluation/corpus-v3-check
node --test tests/corpus-v3.test.ts
```

The [generator](../../../scripts/corpus-v3.ts) checks IDs, evidence bounds, quote uniqueness, non-whitespace coverage, source size, contact-shaped strings, qualifiers, decision keys and pair invariants. [Mutation checks](../../../tests/corpus-v3.test.ts) reject detached conditions, changed quantities, misclassified spans and lexical overlap. The two JSON files use UTF-8, LF, two-space indentation and a final newline. The manifest identifies the split by its entire file digest. Component hashes cover compact JSON for ordered ID and source pairs, cases without `source`, and the ordered pair list. Generator hashes use LF-normalised source. Each row also hashes its exact UTF-8 text and its screening form.

The screen reconstructs 1,767 legacy entries, verifies their ordered hash against v2 and adds both verified v2 splits once (144 rows). The sample is already included. The resulting 1,911 reference entries can include repetitions. Screening found **0 normalized duplicates** and **0 near-match flags in 285,264 comparisons**. That comprises 275,184 new-to-prior comparisons and 10,080 new-to-new comparisons across groups. Exact duplicate checks also apply within groups. Screening uses NFKC, lowercase and non-word separator normalization, then a one-token edit for texts of at least four words or 85% agreement in unique adjacent word pairs relative to the larger set, with at least four pairs per side.

## Provenance and limits

Codex authored and reviewed this fictional material. The author and reviewer were the same AI, with no independent human adjudication. All rows are development-only. No examples were collected from clients, used for training or counted as blind evidence. Sealed inputs and private drafts were inaccessible to this screen. Lexical comparisons cannot establish semantic independence. Preserve this snapshot and publish a versioned correction if a key changes. Refer to the case ID and split hash when reporting a dispute.
