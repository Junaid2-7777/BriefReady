# BriefReady public corpus v2

**14 December 2026 · 144 new English examples in 36 synthetic scenario groups.** A group is one underlying job with four variations. [Inspect the manifest](manifest.json), [open a short sample](sample.json) or [read the original annotation plan](../../../docs/final-sprint/03-auditable-dataset.md). This version adds semantic labels alongside the [1,356 historical extraction pairs](../../../docs/07-execution/model-development/README.md). The counts describe different kinds of records.

## What is in each file?

| File | Distinct groups | Project / mixed / unrelated | Explicit scope items | Keyed first decisions | Complete controls |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Development](development.json) | 18 | 36 / 18 / 18 | 153 | 15 | 6 |
| [Training candidates](train-eligible.json) | 18 | 36 / 18 / 18 | 146 | 10 | 6 |
| [Development sample](sample.json), already counted above | 6 | 6 / 3 / 3 | 30 | 2 | 1 |

The sample contains 12 selected development cases for a live paired check. Only the first two rows contribute to the published total. The 72 training candidates have distinct stems. Any future provider import requires separate prompt, completion, licence and task validation. This release includes no new model training.

Codex wrote and reviewed all 36 [scenario groups](../../../scripts/corpus-v2-stems.ts) against the project rubric. Each group has one authored mutation plus mechanical variants. Every exported row passes the deterministic checks below. The same AI authored and reviewed these public keys. There was no second human rater, so agreement is unmeasured. All text is invented. No user submissions, contact records or private evaluation material are included. Use the development split for investigation, demonstrations or regression tests. Exclude it and its siblings from training and independent studies.

### Read a case

- **A** is the base commission. **B** changes one consequential detail or moves a governing sentence without changing its meaning. **M** retains A and inserts an independent personal question. **X** contains only that question. All four share a stem and split. Each split contains 54 links between cases, 18 per transformation. The links span A to B, A to M and M to X.
- `source` is the exact decoded message. Half-open UTF-16 positions in `atomKeys`, `decisionKeys`, `context` and `unrelated` refer to that string. Each scope anchor covers its governing clause, including a second sentence when needed. Dates and quantities retain their referents. `forbidden` lists known unsupported readings. Family-level `tags` describe the challenge across related variants. A changed variant may settle an ambiguity mentioned by a tag.
- `atoms` gives case-local ID, required meaning and verbatim anchor. `open` gives ID, missing or unclear status, question and nullable quote. Missing decisions have no span. `top` lists acceptable first decisions. An empty list declares a complete control. A null value leaves order ungraded. [Key conventions](../../../docs/07-execution/benchmark-protocol.md)
- `D07-A` has an attached approval condition. `D07-B` removes it. The 12 packets and the care guide survive both readings. `D04-A/B` and `D12-A/B` preserve all scope while moving an exception or line limit within a long inventory. The longest development request is 9,302 UTF-16 units.

## Rebuild and audit

From the repository root on Node 24 after `npm ci`, run the following offline commands. Without `--out`, the first command compares all four generated files to the committed bytes. The second writes a fresh copy under the ignored evaluation directory.

```powershell
npm run corpus:v2
npm run corpus:v2 -- --out .evaluation/corpus-v2-check
node --test tests/corpus-v2*.test.ts
npm run replay:v2 -- --out .evaluation/corpus-v2-check/current.json
```

The [generator](../../../scripts/corpus-v2.ts) checks IDs, source limits, contact-shaped strings, status, evidence, qualifiers, coverage of every non-whitespace source character and mutation invariants. It rejects overlaps between groups and checks each known source string against the new rows. Generation fails on an invalid label or overlap flag. Inspect the cause before approving any change. Report a disputed key with its case ID, file digest, wording and proposed correction through the [project repository](https://github.com/Junaid2-7777/BriefReady). Preserve earlier evidence and issue a versioned amendment for a semantic change.

File hashes cover UTF-8 JSON with two-space indentation, LF and a final newline. Individual source hashes cover UTF-8 of the decoded string before search normalization. The [manifest](manifest.json) also hashes the ordered ID and source pairs, the grading fields in the generator’s declared order, the reference inventory and the LF-normalized generator files. Use the file digest to identify the entire split.

**Overlap screen.** The reference inventory contains 1,767 entries with possible repeats across lists. It covers the 1,356 historical training examples, 86 short challenges, 20 public cases, 12 intake cases, 288 scope checks, three filed workspace examples and two prompt examples. The screen found 0 normalized duplicates in 144 new rows and 0 near-match flags across 264,528 comparisons outside a common stem. It uses NFKC, case folding and punctuation/whitespace normalization for screening, then checks a one-token edit at four or more tokens and 85% shared unique bigrams relative to the larger set at four or more bigrams per side. Private Invent drafts and sealed inputs were outside this screen. These checks cannot establish independent meaning.

## Replay failures without inference

The [replay script](../../../scripts/corpus-v2-replay.ts) runs the 72 public development cases through the real parser, clause verifier and export functions. Most candidate fields come directly from the key. Four deliberate challenges withhold a second-sentence guard, invert an exclusion, turn an undecided action into an instruction or propose a personal question as work. The negotiated path also receives scripted intake references. The same candidate records reach both releases. The R2 parser receives its original records-only format.

For a paired replay, give the script a clean, separate checkout at [the filed Round 2 revision](https://github.com/Junaid2-7777/BriefReady/tree/b9d4bc4eddfb646e257c28da759895afea1e09ce). Replace the example path with the location of that checkout. A checkout of the mutable main branch is rejected.

```powershell
npm run replay:v2 -- --r2 "C:\path\to\BriefReady-R2" --out .evaluation/corpus-v2-check/paired.json
```

The receipt retains failed rows, source and candidate hashes, and full outputs for selected witnesses. A mechanical pass checks disposition, evidence locations, keyed record presence, applicable categories, listed guard/phase/count/exception strings, open status and unnecessary questions on complete controls. Mixed equality compares line, question and export bytes against A. Individual labels and date meanings still require inspection. These checks supply verifier diagnostics. They do not establish model accuracy, semantic question quality or production availability.

| Verifier check on 14 December | Mechanical passes | Separate personal asks held | Mixed outputs matching their base |
| --- | ---: | ---: | ---: |
| Filed R2 `b9d4bc4` | 29/72 | 0/18 | 0/18 |
| R3 `cdee691`, checks without filtering or holding | 34/72 | 0/18 | 0/18 |
| R3 `cdee691`, negotiated intake | 54/72 | 12/18 | 10/18 |
| R3 `159eacb`, checks without filtering or holding | 36/72 | 0/18 | 0/18 |
| R3 `159eacb`, negotiated intake | 72/72 | 18/18 | 18/18 |

The [initial diagnostic](initial-replay.json) records exactly what failed. R2 had no explicit hold or mixed outcome, so the R3 disposition test necessarily penalizes those legacy rows. In D01-M the unrelated seat purchase stayed in the old checklist under “To be confirmed”. D07-A lost the printing condition. D08-A promised publication despite the choir’s unresolved decision. D02-A is a successful control for both versions because the phase-one exclusion survived a misleading candidate. The CSV owner was categorized differently.

The [follow-up at 159eacb](replay.json) kept the same hashes for all 72 candidate batches and their intake references. Both receipts identify the checker files by SHA-256. The changes addressed informal personal requests, missing print quantities and quiz-content ownership on these known examples. Negotiated intake returned 54 reviews with 166 matching evidence spans and 18 holds. The [additional regression checks](../../../tests/corpus-v2-replay.test.ts) compare unchanged scope lines across the 54 case links, verify exact matching outputs on the 18 mixed pairs and check both exports for the role of the card proof, invoice preview and billing guide deadlines. The original mechanical category check alone did not detect those shortened deadline labels.

These are exposed, deliberately scripted probes. A perfect mechanical replay after looking at the failures does not certify the deployed configuration. An additional check after the first follow-up found a redundant print-count question when the quantity appeared in a separate sentence. Revision `159eacb` corrected that case. The 72 previously scripted outputs stayed unchanged. Keep all user-facing scope and release claims tied to the live or independently held-out observations in the dated study.

**Limits.** The vocabulary and case mix reflect a time-boxed English development exercise. Every unrelated example asks for personal advice. The long cases use synthetic inventories. Numeric, spelling and position variants test behavior on related inputs. Treat this as 36 scenario groups, with no estimate of traffic prevalence, multilingual reach or unaided user success. Use the [dated study](../../runs/2026-12-14-round3/README.md) for product comparisons and release decisions.
