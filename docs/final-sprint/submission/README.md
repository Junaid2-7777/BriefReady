# Team Crashout product report

[Public PDF for filing](https://raw.githubusercontent.com/Junaid2-7777/BriefReady/70810737ad5428c4f7bec11843d64ccbfb78641a/output/pdf/BriefReady_Round3_Crashout.pdf) · [Repository copy](../../../output/pdf/BriefReady_Round3_Crashout.pdf) · [Latest benchmark evidence](../../../benchmarks/runs/2026-12-14-request-intake/README.md) · [Check the eight filing items](../EVALUATION-AND-RELEASE.md#filing-packet-and-evidence-records)

The first page links the working project, source and benchmark report. Page 2 covers the feature set and implementation. Page 3 reproduces the filed commitments. Page 4 gives test outcomes and limitations. Page 5 covers data, the opt-in pilot, next steps, individual contribution and AI involvement. Junaid Ahamed is the sole entrant and files Team Crashout’s entry. [Signed-out public verification](../../../benchmarks/runs/2026-12-14-request-intake/release.json)

## Rebuild the PDF

From the repository root, install the application dependencies using `npm ci`. They include the brand fonts. The Python generator was checked with Python 3.14 and the versions below. Use a local virtual environment for report dependencies.

```powershell
python -m pip install reportlab==5.0.1 fonttools==4.66.1 brotli==1.2.0 pillow==12.3.0 pypdf==6.20.1
python docs/final-sprint/submission/build_report.py
```

[The generator](build_report.py) reads the exact promises from the [sprint index](../README.md), the [v3 manifest](../../../benchmarks/corpus/v3/manifest.json), the [holiday adapter receipt](../../../benchmarks/runs/2026-12-14-round3/holiday-pilot.json) and [report wording and results](evidence.json). Recheck the tested revision and denominators before updating this dated snapshot. Generation verifies page count, document outline, all three promises and link annotations. Render with Poppler and inspect all pages after edits.

```powershell
New-Item -ItemType Directory -Force -Path .evaluation/report-preview
pdftoppm -r 120 -png output/pdf/BriefReady_Round3_Crashout.pdf .evaluation/report-preview/page
```
