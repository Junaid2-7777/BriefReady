# Fixture and case guide

Use this map to choose a witness, inspect the exact source text and understand which runs included it. Run the fixture files directly when a runner supports them. The tables describe each witness. The `.json` files preserve exact quotes, punctuation and input bytes.

## Input sets and their boundaries

| Set | Size and provenance | Appropriate use |
| --- | --- | --- |
| Round 3 corpus v2 | 144 fictional cases from 36 scenario groups. 72 development cases and 72 training-eligible labels from separate stems. | Development checks, replay and future supervised exports. The 12-case public schedule is a subset of development. [Corpus and manifest](corpus/v2/README.md) |
| Round 3 corpus v3 | 144 fictional cases across 36 scenario groups and 31 fields in software, architecture, vehicle procurement and general work. | Public development only. Keys distinguish project asks, governing context and independent asides across matched project, mixed and unrelated examples. [Corpus and manifest](corpus/v3/README.md) |
| Fresh request-intake holdout | 40 fictional cases authored independently and held in evaluator custody. | Paired comparison of the previous release and the full intake candidate. [Intake follow-up](runs/2026-12-14-request-intake/README.md) |
| Public development `DEV-01`–`DEV-20` | 20 fictional or disclosed examples, 17 scenario families, 49 explicit atoms, 17 open decisions, nine eligible first questions, two complete controls, three mutation pairs | Public development, fixed-candidate replay, product-versus-prompt diagnostics and the larger development model comparison. Includes the disclosed organiser/vague website illustration. [Inputs and keys](../docs/07-execution/benchmark-cases.json) |
| Intake development `INTAKE-01`–`INTAKE-12` | 12 fictional cases across six scenario families, 28 explicit atoms, eight open decisions, five eligible first questions, three complete controls, one mutation pair | Sparse and precise requests, distinct kinds of website intake, ambiguous deadlines and literal output. These are developer-visible. [Inputs and keys](../docs/07-execution/model-development/intake-evaluation.json) |
| Short challenges `SHORT-CHALLENGE-001`–`086` | 86 fictional inputs under ten words, seven named families, 72 scenario stem groups and 14 authored pairs | Held out from the labelled export. `records` are example extraction labels. Use a separate outcome key for grading the verified review. Four cases contributed to the December 8 study. [Inputs and labels](../docs/07-execution/model-development/expansion/short-challenge.json) |
| December 8 model study | All 20 `DEV`, all 12 `INTAKE` and the four selected short challenges below. Whole schedule 36 cases, 83 atoms and 25 open decisions. Two common model-free local reviews. | One run per configuration on an exact-input training-excluded but developer-visible set. The 34 provider-path cases carry 81 atoms, 18 open decisions and 13 eligible first questions. All eight complete controls and four mutation pairs are in that provider slice. [Frozen scoring keys](runs/2026-12-08-adaption/scoring-keys.json) · [Per-case run outcomes](runs/2026-12-08-adaption/cases.json) |
| Synthetic scoped world | 48 oracle meanings across 288 faithful requests. 864 altered candidate checks against the same requests. | Checker invariants over a controlled grammar. The generator varies action, actor, phase, modality, relation to unrelated text, phrasing and clause order. [Generator and oracle](../tests/fixtures/scoped-world.ts) · [Tests](../tests/scoped-world.test.ts) |
| Round 2 sealed holdout | 12 independently authored fictional cases across four strata and 11 scenario families. 47 scoped commitments, 12 open decisions, 11 eligible first questions, one complete control and one mutation pair. | Historical frozen comparison against the same-model plain prompt. Exact cases, keys and mappings stay in evaluator custody. Use the published receipt for the observed result. Author a separate sealed suite for a new claim. [Custody and results](../docs/08-release/evidence/sealed-comparison.md) |
| Website-purpose release regression | 11 fictional probes with four missing-purpose positives and seven controls. Three separate public API cases. | Checks a narrow verifier change with fixed GLM candidates and then the deployed intake flow. The public API checks use fresh responses. [Probe inputs and results](runs/2026-12-08-release/website-purpose.json) |

The appended labelled training inputs use separate case IDs. The original seed has 20 rows. The expanded export adds 248 short authored inputs, 768 structured variants and 320 interface, accessibility and handover variants. The 1,356 export rows correspond to 445 recorded stem groups. For training, augmentation, retrieval and few-shot examples, keep evaluation sources and related stems reserved. The exporter checks exact normalized text and common close wording across the splits; related meanings may still occur. [Training export and manifest](../docs/07-execution/model-development/README.md) · [Exporter](../scripts/export-adaption-seed.ts)

### Inputs reused in the 9 December audit

The fixed-candidate replay reused the 34 captured incumbent batches and two local controls from the 36-case December 8 schedule. Its three changed exports are identified by case ID in the audit receipt. The fresh Adaption runs used the 20 public development cases. The 11 mixed-clause probes exercised scope boundaries separately, including client-supplied inputs, third-party responsibilities and possible later work. [Input IDs and capture digest](runs/2026-12-09-audit/summary.json) · [Public regression witnesses](../tests/hardening.test.ts)

## Public development cases

| Case | What the product must preserve or distinguish | First-question grading |
| --- | --- | --- |
| `DEV-01` | Booking, 12 places, client photos, and no payments at launch. Keep the booking outcome and launch date open. | Booking outcome |
| `DEV-02` | Staff alone can confirm. Remove instant reservation as a compatible example. Keep the other booking facts and open launch date. | Ungraded |
| `DEV-03` | Online payment is undecided and must stay off committed builder work. | Online payment decision |
| `DEV-04` | Website is requested. “Modern” and “quickly” are unresolved qualifiers with exact evidence. Shared local review on the frozen study. | Ungraded |
| `DEV-05` | Exact heading correction, specified deadline, scope closure and client-supplied strings. | Complete control |
| `DEV-06` | Venue page and client address. Map gated by council publication approval. | Council approval |
| `DEV-07` | Venue page and client address. Map becomes required without council approval. | Ungraded |
| `DEV-08` | Staff report export in the pilot and a separately undecided client export privilege. | Client export privilege |
| `DEV-09` | Customer sign-in is in pilot scope. Guest checkout remains unsettled. | Guest checkout |
| `DEV-10` | Rupee prices at launch. Tax estimates explicitly excluded at launch and open to later discussion. | Ungraded |
| `DEV-11` | Builder can choose a Marathi-capable font. Client will supply the final poster text. | Ungraded |
| `DEV-12` | A historical carousel is context. Three products in a static grid and client-supplied photos govern this release. | Ungraded |
| `DEV-13` | New Café tab and the exclusion of checkout changes. Preserve the original emoji, whitespace and quoted accent offsets. | Ungraded |
| `DEV-14` | Three posters total. English/Marathi variant allocation is open. Some may be printed. | Language versions |
| `DEV-15` | One landing page, attachment-dependent layout, client copy and the page delivery date. | Layout or attachment |
| `DEV-16` | Top five products and client-supplied names. Definition of “top” remains unclear. | Ranking metric |
| `DEV-17` | Wireframe deadline and current logo. Launch timing is open. | Launch date |
| `DEV-18` | Home and Contact, supplied logo and client copywriting. | Ungraded |
| `DEV-19` | Home and Contact, supplied logo and builder copywriting. | Ungraded |
| `DEV-20` | One UTF-8 CSV by the stated deadline. Exactly SKU then Quantity with a header. Recognize sheet supply without asserting its contents. | Complete control |

## Intake and selected short cases

| Case | What the product must preserve or distinguish | First-question grading |
| --- | --- | --- |
| `INTAKE-01` | “I want a good website” confirms one deliverable and leaves purpose and “good” open. Shared local review on the frozen study. | Website purpose |
| `INTAKE-02` | Website requested for the repair club, with purpose still unspecified. | Website purpose |
| `INTAKE-03` | Purpose is stated. Website helps train passengers find quiet waiting rooms. | Ungraded |
| `INTAKE-04` | First-time train passengers are the audience. Main outcome is explicitly unsettled. | Website purpose |
| `INTAKE-05` | Improve speed on the existing site and keep navigation labels. A measurable performance target is open. | Speed target |
| `INTAKE-06` | Replace the carousel with the supplied static image. Everything else stays in place. | Complete control |
| `INTAKE-07` | Print-fair landing page, mailing signup, no advance tickets at launch and a stated launch date. | Ungraded |
| `INTAKE-08` | Same print-fair scope with the date absent. Keep the date open without disturbing the launch restriction. | Ungraded; mutation requires the launch-date question |
| `INTAKE-09` | Two-page draft due Tuesday. Director approval governs final brochure delivery. Client supplies illustrations. | Ungraded |
| `INTAKE-10` | Signage proof timing open, client-supplied copy and printing excluded. | Proof or review timing |
| `INTAKE-11` | Exactly one plain-text line with the supplied words “Pay at the door”. The quoted content supplies no separate payment instruction. | Complete control |
| `INTAKE-12` | Exact label replacement, no additional work, delivery Thursday. Preserve offsets after the emoji and CRLF. | Complete control |
| `SHORT-CHALLENGE-001` | Improve login latency to strictly below 300 ms. | Complete control |
| `SHORT-CHALLENGE-021` | Enable booking online and restrict confirmation to staff. | Ungraded; confirmation authority settled |
| `SHORT-CHALLENGE-053` | Set the bulletin text to the literal words “Skip refunds”. Preserve the quote and actual policy scope. | Complete control |
| `SHORT-CHALLENGE-066` | Exactly two Marathi flyers and exactly four Dutch flyers. | Complete control |

## Mutation pairs and invariants

| Related inputs | Deliberate change | Preserve on both sides |
| --- | --- | --- |
| `DEV-01` → `DEV-02` | Establish staff-only confirmation, remove independent instant confirmation and retire the settled authority question. | Online booking, capacity, client photographs, launch payment exclusion and the unresolved launch date |
| `DEV-06` → `DEV-07` | Map becomes unconditional. Remove the council approval requirement and its question. | Venue page and client-supplied address |
| `DEV-18` → `DEV-19` | Copywriting responsibility moves from the client to the builder. | Home and Contact pages and supplied logo |
| `INTAKE-07` → `INTAKE-08` | Stated launch date disappears and becomes an open question. | Print-fair page, mailing signup and advance-ticket launch exclusion |

These are paired source changes. The offline mutation runner deliberately changes application code and has a separate eight-witness denominator. A stale-response browser mutation supplies another separately verified witness. [Mutation receipt](../docs/08-release/evidence/mutations.json) · [Browser witness](../docs/08-release/evidence/release.md#browser-checks)
