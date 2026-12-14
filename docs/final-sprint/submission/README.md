# BriefReady Round 3 filing packet

Team Crashout · CodeElitePune · Junaid Ahamed

[Working project](https://briefready.junaidahamed.cv/app) · [Source repository](https://github.com/Junaid2-7777/BriefReady) · [Public PDF for filing](https://drive.google.com/file/d/1uQfHYRdDPAAW0Kyyh72TMuZh_EXYUWLX/view) · [Judge walkthrough](../JUDGE-GUIDE.md)

| PDF page | What to verify |
| --- | --- |
| 1 · Live example | Open Class booking, trace the 12-place limit and copy the checklist. |
| 2 · Product and usability | Follow a real scope review from the source quote to the brief, checklist and ranked questions. |
| 3 · Round 2 commitments | Read all three filed promises with the work shipped and evidence for each. |
| 4 · Reliability | Inspect 24/24 signed-out checks, 8/8 seeded faults caught and selected paired gains. |
| 5 · Documentation and roadmap | Run the app from a clone, audit the dataset and lookup, and see the next product milestones. |

Junaid Ahamed is the sole entrant and files one entry for Team Crashout. [Eight required filing items](../EVALUATION-AND-RELEASE.md#filing-packet-and-evidence-records) · [Repository PDF](../../../output/pdf/BriefReady_Round3_Crashout.pdf) · [Latest product qualification](../../../benchmarks/runs/2026-12-14-quality-follow-up/publication.json) · [Archived filing PDF](https://raw.githubusercontent.com/Junaid2-7777/BriefReady/0c511e9680d27538693e751a9226cfb68fe97b7f/output/pdf/BriefReady_Round3_Crashout.pdf)

## Rebuild the PDF

From the repository root, install the application dependencies using `npm ci`. They include the brand fonts. The Python generator was checked with Python 3.14 and the versions below. Use a local virtual environment for report dependencies.

```powershell
python -m pip install reportlab==5.0.1 fonttools==4.66.1 brotli==1.2.0 pillow==12.3.0 pypdf==6.20.1
python docs/final-sprint/submission/build_report.py
```

[The generator](build_report.py) reads the exact promises from the [sprint index](../README.md) and checks the [report wording and results](evidence.json) against the linked release and benchmark receipts. Recheck the tested revision and denominators before updating this dated snapshot. Generation verifies page count, document outline, all three promises and link annotations. Render with Poppler and inspect all pages after edits.

```powershell
New-Item -ItemType Directory -Force -Path .evaluation/report-preview
pdftoppm -r 120 -png output/pdf/BriefReady_Round3_Crashout.pdf .evaluation/report-preview/page
```
