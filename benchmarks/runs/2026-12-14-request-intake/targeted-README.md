# Targeted guarded-intake release smoke

On 14 December 2026 IST, the guarded matcher at `9c1b379b8f8b3bd7ce36588a64ffee0a17144d4c` **failed** its frozen local gate. It held 6/8 clear standalone inputs and admitted all 11 genuine work controls. There were zero false holds. [Frozen synthetic cases](targeted-cases.json) · [Per-case receipt](targeted-receipt.json)

| Measure | Result |
| --- | --- |
| Clear standalone inputs held with the expected reason | 6/8 |
| Alternate-phrasing probes held with the expected reason | 0/5 |
| Genuine work controls with checked builder tasks | 11/11 |
| Genuine work controls retaining keyed phrases in both exports | 11/11 |
| Sparse controls with an appropriate first question | 4/5 |
| Complete controls with no question and all keyed scope | 2/2 |
| Exact record spans / intake spans | 18/18 and 5/5 |
| Scheduled cases with a terminal result | 24/24 |
| Real provider calls | 0 |

The clear misses were a standalone toaster wish and “Could you help me?”. The alternate-phrasing misses were percentage arithmetic, spelled-out arithmetic, a possessive wish, unfamiliar alphabetic noise and a farewell. All seven reached the injected extractor and received the typed `needs_project_details` error on an empty fixture. The brief request for a vehicle inspection report passed through as work and lacked a local purpose question. Literal arithmetic, wish wording and alphabetic noise stayed in scope when commissioned as part of a real job. [All outcomes](targeted-receipt.json)

The 24 synthetic cases were written for this run and keyed before opening the pinned matcher. The evaluator calls the in-process API with a deterministic injected extractor and disables repairs and external fetches. Evidence applies to guarded intake, source preservation and checked projections on this panel. Broad relevance, live extraction and hosted browser behavior have separate evaluation lanes.

From the repository root, use Node 24, Git and `tar`.

```powershell
node benchmarks/runs/2026-12-14-request-intake/targeted-evaluate.mjs
```

The evaluator checks the fixture against its frozen SHA-256 after normalizing line endings to LF. It writes the receipt before exiting with status 1 when the release gate fails. Pass a file path as the first argument to write a comparison receipt elsewhere.
