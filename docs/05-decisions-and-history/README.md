# Decision history and provenance

This directory answers why Team Crashout chose the proposal it did. Entries describe decisions made during Round 1 planning on 6 December 2026. The current reference for what Junaid Ahamed proposed to build is the [nine-page proposal in Markdown](../02-round-1-proposal/BriefReady_Round1_Crashout.md).

## Reading order

1. [Candidate ledger and score matrix](100-candidate-ledger.md) lists all 100 original directions, their stable IDs, the reason-category of each cut, and the five rubric scores for each of the 20 finalists.
2. [Original ranked review](ranked-20.md) preserves the full user-facing assessment. It includes what the organisers requested, the culling method, all 20 pitches from strongest to weakest, each stress case and critique, the proposed architecture and three-round plan for the recommended idea, and the initial evaluation suggestion.
3. [Selection challenges and decision trail](selection-rationale.md) records the alternatives that most nearly displaced the recommendation and the failure cases behind the choice.
4. [Claude proposal-generation prompt](claude-generation-prompt.md) preserves the complete prompt as sent, including its blank input fields, worked example, scope, privacy, rounds, visual direction, output instructions and three PDF quality checks. To reuse it, [open the original as plain text](https://raw.githubusercontent.com/Junaid2-7777/BriefReady/025a3939efa7480bc65563857e74291f13cebce4/docs/05-decisions-and-history/claude-generation-prompt.md) and copy all of it. The link targets the first archive commit. The plain-text view preserves the original numbering and line breaks. The finished proposal contains the actual roster.

## Which decisions govern today

| Stage | Decision and source | Consequence |
|---|---|---|
| Organiser brief | Build BriefReady around one pasted request, visible source evidence, distinctions between confirmed, unclear and missing details, an editable brief and checklist, and copyable client questions. | All 100 candidates were assessed as variants of the same product. |
| Ideation | The team asked for 100 candidates culled to 20 individually viable directions, ranked against the published rubric. The assessments were paper tests. | The worksheet records relative judgments. It supplies neither official scores nor evidence about competitors’ undisclosed submissions. |
| Recommendation | The published review led with Two Possible Builds and a booking example. It also identified the strongest general-purpose evidence check and a specialist design-studio alternative. | The neutral question and two possible customer experiences became the explanatory centrepiece of the proposal. |
| OpenAI discussion | Junaid reported having an OpenAI API key. The plan proposed a server-side model call and Structured Outputs. | Provider access was reported. This exchange did not establish a tested integration or select a specific model. |
| Proposal generation | Claude received a request for a polished PDF with original diagrams and proposed-interface illustrations. The full prompt here was written for that request. It distinguishes the official submission template, if available, from a fallback layout. | Editorial and render instructions apply to the competition document. For example, the proposed booking pictures in the PDF do not create a product requirement to generate images. |
| Actual proposal | Team Crashout’s solo proposal leads with source-backed commitments. The model proposes records, application code checks them against the source, and a human can inspect and edit. Two Possible Builds explains the most consequential unresolved decision in text. | Use the proposal’s checks and examples when implementing. Preserve the historical shortlist in its original order; its ranking and the final proposal’s feature emphasis answer different questions. |
| Later provider discussion | Junaid reported US$2,750 in Adaption AI credits and raised using them instead of the OpenAI key. | The PDF remains a historical record that names OpenAI. A provider change is open pending credit eligibility and a suitable model successfully returning the review schema. |

The original prompt body is 19,258 UTF-8 bytes, including its final line break, with SHA-256 `0e38bbcebe7994afd1318c11cb334985d038eb6445dc16a06df1fc3583150350` using LF line endings. The initial recommendation and the Claude prompt were authored with AI assistance. Claude’s specific work on the submitted-format document is disclosed on proposal page 9.
