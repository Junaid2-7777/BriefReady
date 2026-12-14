# BriefReady Round 3 filing packet

Team Crashout · CodeElitePune · Junaid Ahamed

[Working project](https://briefready.junaidahamed.cv/app) · [Source repository](https://github.com/Junaid2-7777/BriefReady) · [Public PDF for filing](https://raw.githubusercontent.com/Junaid2-7777/BriefReady/0c511e9680d27538693e751a9226cfb68fe97b7f/output/pdf/BriefReady_Round3_Crashout.pdf) · [Judge walkthrough](../JUDGE-GUIDE.md)

| PDF page | What to verify |
| --- | --- |
| 1 · Live example | Run Class booking, trace the 12-place limit and copy the checklist. |
| 2 · Product and usability | Check the feature list and the shared TypeScript path from source to outputs. |
| 3 · Round 2 commitments | Read the exact three promises, what was built and what qualified for release. |
| 4 · Reliability | Inspect the signed-out workflows, controlled tests and both blind candidate comparisons. |
| 5 · Documentation and roadmap | Run the project from a clone, review the corpus and pilot evidence, and check the next acceptance targets. |

Junaid Ahamed is the sole entrant and files one entry for Team Crashout. [Eight required filing items](../EVALUATION-AND-RELEASE.md#filing-packet-and-evidence-records) · [Repository PDF](../../../output/pdf/BriefReady_Round3_Crashout.pdf) · [Publication checks](../../../benchmarks/runs/2026-12-14-routed-qualification/judge-publication.json)

## Rebuild the PDF

From the repository root, install the application dependencies using `npm ci`. They include the brand fonts. The Python generator was checked with Python 3.14 and the versions below. Use a local virtual environment for report dependencies.

```powershell
python -m pip install reportlab==5.0.1 fonttools==4.66.1 brotli==1.2.0 pillow==12.3.0 pypdf==6.20.1
python docs/final-sprint/submission/build_report.py
```

[The generator](build_report.py) reads the exact promises from the [sprint index](../README.md), the [v3 manifest](../../../benchmarks/corpus/v3/manifest.json), the [browser calendar receipt](../../../benchmarks/runs/2026-12-14-bank-holidays/receipt.json) and [report wording and results](evidence.json). Recheck the tested revision and denominators before updating this dated snapshot. Generation verifies page count, document outline, all three promises and link annotations. Render with Poppler and inspect all pages after edits.

```powershell
New-Item -ItemType Directory -Force -Path .evaluation/report-preview
pdftoppm -r 120 -png output/pdf/BriefReady_Round3_Crashout.pdf .evaluation/report-preview/page
```
