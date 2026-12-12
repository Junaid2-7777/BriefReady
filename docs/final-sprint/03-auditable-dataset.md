# 03 · A larger, auditable dataset

[Filed commitment](README.md#what-we-filed) · [External data and model training](04-adaption-external-data.md) · [Paired evaluation](EVALUATION-AND-RELEASE.md)

## Deliverable and baseline

The sprint delivers a labelled corpus delta, a way to rebuild its manifest and export, and a replay receipt that shows what changed on known failures. A separate sealed set measures the final build. The [public-source experiment](05-public-source-pilot.md) tests whether fresh facts can help the user without changing the scope they can quote. A dataset release can pass on its own evidence even when the lookup remains offline or a new model fails its bake-off.

The original v1 training export contains **1,356 verified synthetic examples, 31 reported families and 445 recorded stem groups**. The exporter found **3,082 candidate records**. The old evaluation and short challenge are developer-visible and reserved. The Invent run reported **1,021 screened prompts** from four model-generated batches. Those prompts still need labels and provenance review before they count as reviewed data. Earlier provider-side training and its serving comparison remain tied to the old export digest. [Corpus history and entry points](../07-execution/model-development/README.md) · [Training and serving receipt](../07-execution/model-development/trained-extractor.md) · [Benchmark fixture index](../../benchmarks/FIXTURES.md)

The v1 targets have only 91 Missing records across 51 of 1,356 rows and a documented mismatch for 16 generic scope closures. These are tractable coverage problems. Add neutral gaps, fully specified controls, mixed text, off-topic near misses and difficult scope bindings. Keep the v1 artifact intact. Fix a documented label only in a new version with an explicit audit trail and regenerate the corresponding digest. [Original label review](../07-execution/model-development/trained-extractor.md#training)

## Size and diversity targets

| Split | Planned additions | Minimum finish condition | Use and visibility |
| --- | ---: | ---: | --- |
| Reviewed development | 72 | 48 from at least 12 new stem groups | Developer-visible. Prompt iteration, verifier rules, regression, UI and harness checks. |
| Train-eligible extension | 72 | 48 from at least 12 other new stem groups | Developer-visible. Keep provenance and schema separate until a specific training task accepts the row. Export only eligible rows for that task. |
| Sealed Round 3 evaluation | 60 | 40 under the fallback design | Custodian only until the run is graded. Split by reviewable and unrelated targets. Never count these rows as shipped training or development data. |

Minimum reviewed public growth is **96** accepted rows from at least **24** new groups, with a target of **144**. Keep case, eligible training pair, annotation, source family and stem counts separate. Repeating a template with different numbers, swapping client names or adding an emoji can test invariants. Each of those is still a variant of the same stem. Do not advertise added volume as new independent scenarios. In a shortfall, report achieved accepted rows, new groups and gap by lane. [Comparative evaluation design](EVALUATION-AND-RELEASE.md#pre-register-the-study)

If no reliable independent sealed author is available, let the public corpus complete and label any exposed comparison as development. A new holdout cannot become sealed by moving an already inspected file to a private directory. Reviewability, evidence and regression acceptance still apply.

## Author around decisions

Use a stem card with one plausible job, a planned source structure, a list of actual obligations, a deadline or constraint map, one pair of questions that might matter, and the reason to vary it. An independent author can apply this brief without seeing extractor examples. Publish synthetic examples with an explicit provenance label and the stated language and domain coverage.

| Coverage target | New situations to write | Admissible variations |
| --- | --- | --- |
| One request for several services | An event brochure plus event signage and handover. Software booking plus staff training. A catalogue photography job with crops, file delivery and client-supplied products. | Switch which task is conditional. Add or move a dated approval. Replace a global cap with a per-service count. Keep all other facts the same. |
| Long text within the current limit | Forwarded request with correction lines, prose and bullets, or a long list of deliverables with the actual date near the end. | Put the same decisive clause first, in the middle and last. Vary boilerplate outside the governing clause. Preserve original line endings as measured by the transport. |
| Wording that changes the quote | “Up to” versus “exactly”, condition shared across two deliverables, revised date, explicit phase exclusion, and delegated ownership. | Change one semantic fact at a time. Score every invariant. Use repeated words in different clauses to see whether evidence picked the right occurrence. |
| Real ambiguity and missing details | Open sign-off owner, controlled variation versus actual scope expansion, delivery vs draft date, client content owner and decision about launch workflow. | Supply the answer in a different paragraph or quote only a preference. The key lists when the question should disappear and when genuine ambiguity should stay visible. |
| Fully specified microjobs | Exact spelling, content or asset replacement with no discovery step. Tight non-software jobs. Brief requests with an explicit acceptance condition. | Add polite greetings, informal typing or harmless personal context. Confirm the result stays short and no generic question appears. |
| Close off-topic and mixed cases | Buying a car versus building a dealership booking page. Asking for the best glasses versus commissioning product photography. A direct personal advice question next to a photo job. | Retain domain nouns and switch the requested action. Add irrelevant chatter that includes the same numbers, dates or entities as a real task. |
| Source text and presentation | Emoji and combining characters ahead of a quote, curly quotation marks, newline variation, quoted messages with differently scoped speaker roles. | Verify exact UTF-16 offsets and literal copy. Relevance should not become a proficiency test. Cover unknown-language and fragment cases with the conservative ambiguity policy. |

Start with diversity across work types. Balance domain, difficulty, authorship method and behaviour outcome. Include examples whose real requirement appears in the less prominent half of a request. Audit easy-template volume by root cause so the data rewards finding work beyond the first obvious task. The behavioural checks draw on minimum functionality, transformations that preserve meaning and transformations that change it. [Ribeiro et al., CheckList](https://aclanthology.org/2020.acl-main.442/)

## Case, key and export contracts

Use the existing benchmark case and scorer conventions for `atoms`, `open` and `top`. Add relevance and audit metadata alongside them. Project gold keys and provider completions from independently reviewed semantic labels. The current exporter validates candidate structure and checked results on known synthetic inputs. An existing verifier disagreeing with a human-readable gold atom is a failure witness, not grounds to rewrite what the client said. A new training example must also fit the candidate schema selected for that training run. [Existing task key](../07-execution/benchmark-cases.json) · [Existing exporter](../../scripts/export-adaption-seed.ts)

| Field group | Required content | Review rule |
| --- | --- | --- |
| Identity | Set version, case ID, work family, stem ID, variant ID, optional counterpart ID and parent ID. | Stable IDs for unchanged semantics. Any source-text change gets a new case ID or explicit version and new hash. Pair families stay together. |
| Source and provenance | Original exact string and bytes digest, origin category, source reference or generator version, date, intended uses and redaction status. | Hash the incident after approved sanitisation. Retain no unredacted private incident in this repo. Keep consent and attribution locators private when required. |
| Intake | Gold label `project`, `mixed` or `off-topic`, explanation, expected user-facing outcome, optional exact clauses covering project and unrelated text. | For mixed, identify qualifiers that cannot be removed. For off-topic, label the reason and the expected hold or documented abstention. Use a separate public exploratory bucket for unresolved intent disagreements. |
| Scope atoms | Stable IDs, commitment, type, essential quantities, actor, phase, guard, exceptions, evidence span and judgement about materiality. | A keyed atom needs its full governing meaning. A scope assertion can need two anchored clauses. List allowed ways to express it in a brief. |
| Open decisions | Decision IDs, rationale, evidence when ambiguity was stated, unanswered field when genuinely missing, acceptable first decision IDs. | A null `top` is unscored for ordering. An empty `top` declares complete control. Allow ties when two questions can resolve comparable work. |
| Negative checks | Forbidden claims, expected suppressions, expected unchanged outputs for the counterfactual. | Guard against phase promotion, false prerequisites and reassigning client work. Keep visible recovery behaviour for a hold. |
| Review history | Origin category, reviewer role or pseudonymous reference, adjudication state, rubric version, validation/export revision, release visibility. | Every accepted public row has a reviewed key and provenance. Have the reviewer resolve ambiguous annotation before split freeze or quarantine that row. |

**Illustration, excluded from sealed results.** A fictional client asks for “two sponsor posters by Friday. The venue will send sponsor logos. Please prepare a printed proof only if the sponsor lead asks.” The poster quantity and deadline are specified. The venue owns the logo supply. The proof remains conditional on a request by the sponsor lead. A separate line asking about a personal car purchase would label this a mixed input while those four facts remain in scope. Changing “only if” to “regardless of approval” warrants a new variant and a scoped difference in the key. Treat a key amendment that changes the original interpretation as a new version and record why.

### Annotation pass

1. **Read the whole message once.** Identify the actor asking and the product or service they want delivered. A named industry, feature or brand is context unless the person commits to work. Clarify what the phrase controls before writing a candidate.
2. **Walk the scope over clauses.** Write one atom for each quote-relevant obligation or qualification. Locate literal quote and enclosing clause(s). Preserve actor, quantity, unit, deadline role, conditions, exclusion phase and exception. Use evidence for questions only where relevant uncertainty exists in the source.
3. **Find what would actually block the job.** Mark unanswered consequential fields and acceptable neutral first questions. Name what each answer changes. A complete request must have zero problems invented by the key.
4. **Label intake separately.** Read the request and any non-project material without the app’s decision. Keep generic requests to perform definable work in scope even when sparsely worded. For an unrelated question with no deliverable, record what the user actually asked. Seek a second review before calling an unusual project off-topic.
5. **Validate and review** the facts shared or changed by each parent and variant. Compare recovered phrase, offset, mode, actor and phase with the gold. Review disagreements on the source and version the resolved key.
6. **Release only eligible data.** Check source rights, consent and authorised processing before creating a remotely ingestible export. Keep provider prompt/completion generation reproducible from approved source and labels. Produce a reviewer-verifiable corpus version without relying on a provider response.

Sampling validation is useful for generator monitoring. Acceptance still checks that each committed row satisfies the deterministic schema, uniqueness and evidence constraints. Review all new stems, all material qualifier changes and all examples exposed to the judges. Track the extent of manual review of other generated variants. If a generator's invariants cannot be verified, lower the volume and review individually.

## Provenance and allowed use

| Material | Planned treatment |
| --- | --- |
| Newly authored synthetic briefs | Default source. Record who or what authored the stem, generation inputs, manual review and intended uses. Fictional figures and settings are fine. Sanitise plausible contact strings before publication. |
| Current public BriefReady examples | Retain as existing development controls. Do not put their rephrasings, countersibling variants or answer keys into untouched evaluation or a new training split. |
| Consented, redacted briefs | Ask for use-specific permission covering evaluation, publishing and any third-party processing separately. Preserve only approved sanitised content and a private consent locator. Re-annotate after redaction. Use synthetic replacements if a qualifying clause depends on a removed identifier or the permission is incomplete. |
| External datasets | Inspect the card, upstream source, version, licence, fields, content quality and duplication locally first. Fetch only approved material for a named task. Use outside examples as pattern inspiration or a labelled development-only probe when their labels answer a different question. Remove personally identifying details and record derivative attribution where applicable. [External data assessment](04-adaption-external-data.md) |
| Production submissions and mail | Keep client session text out of collection, logging, training and distribution. Use a newly written synthetic reproduction when a user willingly reports a failure and the underlying detail can be abstracted. |
| Generated drafts and provider replays | Count generated candidates as drafts until reviewed. Track separate provenance for each prompt source, target label and replay output. Redact provider-side account material from a public receipt. |

Publish a datasheet with purpose, composition, provenance and collection methods, split and deduplication method, intended and excluded uses, known gaps, version history and a path for reporting erroneous labels. State which languages and authoring contexts the sample covers. An authorship or reuse change can require republishing the manifest and removing affected rows from later training candidates. [Gebru et al., Datasheets for Datasets](https://arxiv.org/abs/1803.09010)

## Prevent leakage before running either arm

1. **Assign families before labelling.** Define a stem group by the underlying request, scope graph and ambiguity. Group paraphrases, translated siblings, one-clause mutations and derived long or short variants. Treat cross-source cases that share an original record as one lineage. Broad categories such as events and design may appear in more than one split if stems and meaningful scenarios are independent.
2. **Search exact and obvious near matches.** Hash UTF-8 bytes for the immutable input. Compare normalised Unicode, whitespace and simple case forms for screening only. Use the existing token/bigram checks as a first screen. Compare candidate pairs across new and legacy data, including old snapshots of prompt examples, model-training rows and generated challenge data. The checker reports duplicate pairs and entire sibling groups. Original evidence always uses the unnormalised input.
3. **Review semantic overlap.** For short requests compare token edits and the actual task. For long requests compare the overlap of meaningful clauses and omit repeated email footers from the screening view. Similarity flags trigger a reviewer decision. Consider a MinHash index only when data volume makes exact pair screening materially slower. [Leakage and duplicate-data study](https://aclanthology.org/2022.acl-long.577/)
4. **Seal the eligible held-out set.** Custodian compares prospective sealed families with exposed families, screens overlap and reports only affected counts, families at an abstract level and hashes. Keep bodies, keys and salt private until grading is done. Use a canonical manifest, exact bytes and a cryptographic digest. A salted disclosure hash helps preserve custody fit for a public repo without exposing very short case text.
5. **Audit training exports at the point of use.** Document dataset source revisions and hashes, selected subset, config, fields, exclusions, allowed training task, transformation code and coach/model identity if used. When importing from Hugging Face, pin the revision, configuration, split and file checksum upstream. Never share the sealed manifest with a training provider. [Hugging Face loading reference](https://huggingface.co/docs/datasets/main/package_reference/loading_methods)
6. **Handle found overlap openly.** Quarantine upstream rows before model training. A post-freeze disclosure lists the duplicated cases, arms affected, original result and a sensitivity view. Replace compromised sealed rows from a fresh, independently written family under a new run ID. Preserve results for the first run.

The normal public development set, any example used in a demo and any recovered case replay seen by an implementing agent are exposed, whether or not they live on GitHub. Use a fresh sealed split for a confirmatory post-event comparison. Archive revealed rows as regressions under their original family.

## Build and replay sequence during Round 3

| Step | Action | Acceptance |
| --- | --- | --- |
| 1. Freeze historical inputs | Regenerate the v1 export locally, record command, source revision and digest, and keep the archived manifest. Inspect the existing candidate and replay loader boundaries. | The 1,356 row count and historical digest are verified on the documented revision or the reason for drift is recorded. |
| 2. Implement v2 delta format | Reuse candidate shape, key semantics and replay runner where possible. Add a named split and strict intake annotations for the new task. Keep v1 and the production HTTP path independent. | Readback of sorted manifests. Same source, key and actual split hashes on two clean runs. Files in VCS contain approved synthetic or consented/redacted material only. |
| 3. Expand and review | Author diverse stems and small, interpretable mutations. Validate labels and quartet conventions using source fixture checks. Track review methods and label exclusions. | Accepted counts by stem, family, split and authoring method. Every reviewed hard clause has exact evidence or the correct absent-source decision. |
| 4. Exercise both replay levels | Script fixed-candidate cases through the current parser, verifier and projections. Run provider variants using equivalent prompts and budgets. | Deterministic replays isolate behavior in the checking and projection layers. Live attempts measure the full extraction route separately. |
| 5. Publish a small failure ledger | Preserve a synthetic reproduction, old and new candidate or reviewed output, expected facts, first useful question, receipt and stored status. | A second operator can reproduce at least a qualifier loss, a mixed-input error and an unsupported export bait on named revisions. Failed or unresolved witnesses remain visible. |
| 6. Publish a scoped inventory | Write the datasheet and release receipt, include public digests and proof for the new dataset and replay. | Committee can count public split rows, review typical evidence and run documented fixture tests from a clean checkout. The sealed custody and any permission records remain access-controlled. |

Existing helpers to inspect at H0 are `npm run train:corpus`, `npm run test:replay`, `npm run test:mutations`, `npm run eval:public` and the [reproduction runbook](../../benchmarks/REPRODUCE.md). The existing corpus command is an extraction training export using `prompt` and `completion`. It is useful for an integrity check. The new corpus contains intake targets and benchmark-only cases that need a separate view. Replaying them does not imply they were sent to an external service or included in tuning.

### Audit and reporting format

- **Corpus manifest** records schema, source commit, label revision, rows, stems, category counts, coverage tags, recency, raw and normalised hashes as appropriate, export hash, and split/custody references. Sort entries deterministically. Record rejected rows separately by cause without publishing restricted strings.
- **Per-case proof** records expected and observed outcome, project/qualifier deltas, whether a change was in extraction or checking, deployed version or offline revision and status. Hash artifacts relative to the study directory. A new replay retains the prior receipt so a regression is visible.
- **Coverage report** includes counts for scope atoms, open decisions, off-topic and mixed cases, complete controls, long positions, guard/actor/phase pairs, language and missing fields. Publish count and denominator for reviewer agreement and overlap checks. Mention unscreened risks and untested families.
- **Stakeholder statement** identifies where the inputs and labels came from, why this dataset resembles the job, and where it is weak. More lexical variety is an input to the quality work. The held-out result and normal product verification establish whether quality improved.

## Exit criteria

The R3 corpus has a reproducible version, accepted rows and stem-level growth, explicit provenance and split boundaries, trustworthy scope/intake targets and a working replay witness. The sealed quick report identifies corpus count, independence, adjudication and selection constraints. Report the lookup evaluation separately, including an explicit qualified activation or a summary of its unsuccessful or blocked check. The submission must make it possible to reproduce how the release got better and to see cases where it still fails.
