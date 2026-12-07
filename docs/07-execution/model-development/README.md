# BriefReady extractor development

[7 December intake results](intake-results.md) records the live model trials, the local browser verification and the cases that drove the verifier changes.

[The training seed](training-seed.json) contains 20 authored synthetic requests across five families. Each target is a candidate batch in the production extractor's schema. The examples cover broad creative requests, fixed edits, conditions and exclusions, responsibility switches, and literal text the extractor should treat as data. The seed contains no client submissions or competition evaluation inputs.

[The intake evaluation set](intake-evaluation.json) contains 12 synthetic requests across six separate families, including three fully specified controls and one paired launch-date change. It covers sparse website requests, stated goals, existing-site changes, ownership, and distinct draft and release requirements. The requests and keys are visible to developers. Keep this split out of training, augmentation, and prompt examples. Obtain independently authored fresh cases before claiming generalization. [Evaluation protocol](../benchmark-protocol.md)

## Validate and export

```powershell
npm run train:seed
npm run train:seed -- --out .evaluation/briefready-seed.jsonl
npm run eval:public -- --suite intake --baseline none
```

The exporter checks for duplicate IDs and normalized requests, overlap with the public development requests, shared family IDs with the intake evaluation, invalid candidate structure, and inaccurate quotes. It then checks that each sourced target survives verification with the intended commitment and its labelled actor, quantity, phase, and guard. For missing targets it validates the candidate question and absence of evidence. The export contains only `prompt` and `completion` string columns. The prompt includes the current extractor instruction and the same serialized client request field used by the API. AutoScientist may apply its own training template. [Adaption raw dataset format](https://docs.adaptionlabs.ai/autoscientist/run-on-non-adapted-data)

## Compare before training

Use the keyed intake suite and the existing public development set. Start with the currently deployed model and one available challenger. Set `ADAPTION_MODEL` for each run without changing the prompt, schema, verification, output caps, or timeout. Preview first, then append `--run` to make provider calls. Keep the same case and repetition schedule across configurations. Use `--case` to select specific provider-path cases for the first sweep. For example, `--case INTAKE-04 --case INTAKE-06 --case INTAKE-07 --case INTAKE-09 --case INTAKE-11 --case INTAKE-12` covers a goal hedge, a narrow edit, a phase exclusion, an approval gate, literal content, and offset handling. Keep zero-inference reviews in whole-product results. Use the captured provider and attempt count to identify reviews that exercised the model.

Grade both configurations on usable reviews, explicit scope missed, unsupported commitments, and neutral first questions. Check that all fully specified controls remain question-free. Compare latency and token use only over equivalent paths and report the sample sizes. The runner stores attempts, model identity, native results, and rendered exports under `.evaluation/`. For an end-to-end comparison with a same-model prompt-only arm, use `--baseline strong` and the [benchmark scorer](../benchmark-score.py) after blinded grading. [Evaluation protocol](../benchmark-protocol.md) · [Credit ledger and limits](../adaption-experiments.md)

## AutoScientist pilot gate

Proceed with supervised fine-tuning when the comparison identifies repeated extraction failures that the candidate prompt and verifier still leave open. Expand only the training split with fictional examples, keeping near-duplicate scenario families together. Spot-check scope and all qualifiers after any synthetic augmentation. Use `processing_mode="raw"` with `column_mapping={"prompt":"prompt","completion":"completion"}` to preserve reviewed targets. If using Adaptive Data to rewrite or expand rows, inspect those rows before training. [Adaption raw dataset format](https://docs.adaptionlabs.ai/autoscientist/run-on-non-adapted-data) · [Adaptive Data overview](https://docs.adaptionlabs.ai/adaptive-data/overview/)

AutoScientist currently requires at least 1,000 effective supervised examples and at least 10,000 for certain large families. The 20-row export is a labelled seed. Confirm the effective minimum and cost for the specific base model, and verify a serving route before launching a capped initial run. The documented result is a downloadable checkpoint, while Adaption inference stacks serve hosted catalog models through the Responses API. Require a serving endpoint that passes the full strict-schema extraction request before comparing a trained candidate with the hosted baseline. Update the deployment only after the actual paste-to-export path passes the same evidence, completion, and question checks. [Supported AutoScientist models and row counts](https://docs.adaptionlabs.ai/autoscientist/supported-models/#row-count) · [Download a checkpoint](https://docs.adaptionlabs.ai/autoscientist/download-the-model) · [Inference stack API](https://docs.adaptionlabs.ai/api/resources/stacks/methods/create)
