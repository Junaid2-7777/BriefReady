# Model providers, credits and decision status

**Project record as of 7 December 2026.** Pages 5, 6 and 9 of the Round 1 proposal name OpenAI. Junaid's subsequent message introduced Adaption as a possible replacement. The team has not recorded a final provider change, model selection or successful provider test. Preserve the archived proposal and its Markdown as historical documents when the implementation changes. [Proposal](../02-round-1-proposal/BriefReady_Round1_Crashout.md)

| Item | Origin | What is established |
|---|---|---|
| Existing OpenAI API key | Junaid's report during Round 1 planning | Available according to the owner. No key value, account check, quota check, or model test is part of the archive. |
| OpenAI Responses API with Structured Outputs | Written Round 1 technical plan | The intended model call returns typed records matching the project's schema. Junaid plans to identify the exact model in Round 2. |
| US$2,750 in Adaption AI credits | Junaid's update after reviewing the PDF, 6 Dec 2026 | Owner-reported available dollar value. Junaid asked to retain this context for later work and suggested using it in place of the OpenAI key. Eligibility of this balance for particular calls, expiry, and remaining balance at build time are unverified. |
| US$2,700 execution ceiling | Junaid's later roadmap instruction, 7 Dec 2026 | Use this amount once for the build and experiments. An Adaption welcome email dated 13 Nov said unspecified hackathon credits had been applied and the account was ready to activate. The message identified neither this event nor the amount, expiry, current balance or eligible operations. |
| US$500 Adaption participant benefit | Public event listing | General event offer for eligible participants. The relationship between that offer and the US$2,750 balance has not been established. |
| US$1,000 in Adaption and US$1,000 in Inkloom credits for the top three | [Verified Round 2 notice](../01-event/rounds-and-rules.md#verified-round-2-selection-notice), 6 Dec 2026 at 23:30 IST | These are potential awards after judging. The build budget includes neither prize. The same notice confirms Crashout's advancement to Round 2. |
| Adaption API and schema support | Public provider documentation reviewed during planning and checked 7 Dec 2026 | Adaption documents a Responses API, credit pricing for hosted inference, and a JSON Schema response format with a strict option on **Chat Completions**. Successful execution of the BriefReady schema on a particular hosted model still needs a test. |

The platform spells its name **Adaption**. Junaid referred to the credits as “adaptationAI” in the update. Both refer to the provider being considered here. The event page identifies Adaption AI as the technology partner. [Event benefits](https://wecodecoders.in/events/codeelitepune) · [Adaption overview](https://docs.adaptionlabs.ai/)

## How the model fits

The backend asks a model to extract candidate statements with types, supporting phrases, commitment qualifiers, unresolved decisions and possible questions. A schema-conforming response still needs application checks. The backend locates the quote and enclosing clause in the original text, checks qualifications and contradictions, and then derives the editable outputs. A quoted “pay online” inside “haven’t decided whether customers can pay online” must stay unresolved. The same evidence rule applies to either provider. [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) · [Adaption Chat Completions response format](https://docs.adaptionlabs.ai/api/resources/chat/subresources/completions/methods/create)

## What would settle the provider choice

**The documented request shapes differ.** OpenAI Responses configures the schema in `text.format`. Adaption documents `response_format.type = "json_schema"` and `response_format.json_schema.strict` on its Chat Completions endpoint. Its Responses endpoint reference, checked on 7 December 2026, does not document the equivalent output-format field. Swapping credentials alone is therefore an unverified migration path. A trial can use the documented endpoint and keep the application record schema and evidence checks fixed. [OpenAI response formatting](https://developers.openai.com/api/docs/guides/structured-outputs) · [Adaption Chat Completions](https://docs.adaptionlabs.ai/api/resources/chat/subresources/completions/methods/create) · [Adaption Responses](https://docs.adaptionlabs.ai/api/resources/responses/methods/create)

1. In the build window, check the account's credit terms and test the selected model and endpoint with the actual record schema. Confirm which API and which credential the backend uses. The two providers can differ in endpoint shape, supported schema features, refusal behaviour and output format.
2. Exercise a clear request, the hedged payment sentence, the booking example and a failure case. Validate records server-side; ensure an invalid, refused, or incomplete result preserves the pasted request for retry. Compare real observed reliability, latency and cost if trials are run.
3. Record the selected provider, model identifier, endpoint, relevant privacy terms and test outcome. If selecting Adaption, explain the departure from the OpenAI proposal in the **updated Round 2 PDF**, architecture diagram, user-facing external-processing notice, README and tool disclosures. Retain the original PDF unchanged.
4. Use the same selected model for both sides of the planned evaluation. The baseline gets a plain brief-generation instruction; the product uses the structured extraction and application checks. Record any other model or prompt differences that might affect interpretation.

Treat that sequence as a proposed way to make the decision. No paid calls, credit redemption or account actions were performed to assemble this archive. There is no approved requirement to implement two providers or automatic failover.

## Keys and request data

Store the selected provider’s secret in the server environment. The OpenAI documentation uses `OPENAI_API_KEY`; Adaption's quickstart uses `ADAPTION_API_KEY`. A judge should be able to open the deployed app without providing a personal credential. Avoid raw request text in application logs. The published Adaption privacy notice and service terms are dated 24 Feb 2026. The notice describes external AI service providers processing inputs and outputs. The terms describe retention of certain transmitted data for service performance. Set the endpoint's storage option explicitly and distinguish application session state, provider response storage and provider operational handling in the release notice. [OpenAI key handling](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) · [Adaption quickstart](https://docs.adaptionlabs.ai/inference-stacks/quickstart/) · [Adaption privacy notice](https://adaptionlabs.ai/privacy-policy) · [Adaption terms](https://adaptionlabs.ai/terms-of-service)

## Provider references

- [OpenAI developer quickstart](https://developers.openai.com/api/docs/quickstart)
- [OpenAI Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Adaption hosted inference pricing](https://docs.adaptionlabs.ai/inference-stacks/models/)
- [Adaption Responses API](https://docs.adaptionlabs.ai/api/resources/responses/methods/create)
- [Adaption Chat Completions schema options](https://docs.adaptionlabs.ai/api/resources/chat/subresources/completions/methods/create)

[Return to the agent index](../README.md)
