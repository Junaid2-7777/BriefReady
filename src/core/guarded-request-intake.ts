import { normalize } from './evidence.ts';
import type { HoldReason } from './intake.ts';
import type { Source } from './model.ts';
import { assessRequest, supportedByGuardedIntake, type RequestIntake } from './request-intake.ts';

const number = String.raw`(?:\d+(?:[.,]\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](?:one|two|three|four|five|six|seven|eight|nine))?)`;
const operand = String.raw`(?:[-−]|minus |negative )?\(?\s*${number}\s*\)?`;
const arithmetic = new RegExp(
  String.raw`^(?:(?:what(?:'s| is)|calculate|compute|solve|evaluate|how much is|work out) )?(?:${number}\s*(?:%|percent) of ${operand}|${operand}(?:\s*(?:[+*/^×÷−-]|plus|minus|times|divided by|multiplied by)\s*${operand})+)\s*(?:=\s*)?[.?!]*$`,
  'u',
);
const standaloneHelp = /^(?:please (?:can|could|would) you |(?:(?:can|could|would|will) you )?(?:please )?)help(?: (?:me|us))?(?: (?:please|with this))?[.?!]*$/u;
const farewell = /^(?:have (?:a (?:good|great|nice|lovely|restful|wonderful|pleasant) (?:day|weekend|evening)|fun)|bye(?: for now)?|see you (?:later|soon)|take care)[.?!]*$/u;
const keyboardNoise = /^(?:[.:!? ,=_*-]*(?:qwerty(?:uiop)?|asdf(?:ghjkl)?|zxcv(?:bnm)?|jkl|hjkl|lkjhg))+[.:!? ,=_*-]*$/u;
const versionHistory = /^(?:which|what) (?:version|release) of (?<product>[\p{L}\p{M}\p{N}. #+_-]{1,50}) (?:first )?(?:introduced|added) (?<feature>[\p{L}\p{M}\p{N} '#+_-]{2,85})\?$/u;
const projectReference = /\b(?:our|your|my|their|this|that|current|previous|internal|project|prototype|brief|requirement|deadline|ticket|client|sprint)\b/u;
const consumerItem = '(?:car|vehicle|motorcycle|motorbike|bicycle|bike|scooter|van|truck|suv|hatchback|sedan|phone|smartphone|laptop|computer|tablet|camera|headphones|headset|watch|television|tv|couch|sofa|chair|desk|bed|mattress|rug|toaster|kettle|blender|microwave|fridge|refrigerator|dishwasher|washing machine|vacuum cleaner|book|guitar|piano|tent|backpack|umbrella|suitcase|cat|dog|pet|apartment|house|flat)';
const consumerWish = new RegExp(
  `^(?:(?:i|we) (?:wish (?:i|we) (?:had|owned)|want|need|would like)|(?:i|we)'d like|(?:i am|i'm|we are|we're) (?:looking|shopping) for) (?:to (?:buy|get|lease|rent|adopt) )?an? (?:(?:new|used|cheap|better|second[- ]hand|electric|hybrid|compact|small|reliable|family|basic|automatic|used electric) )?${consumerItem}[.?!]*$`,
  'u',
);

export function assessGuardedRequest(source: Source): RequestIntake {
  const quote = source.text.trim();
  const text = normalize(quote);
  let reason: HoldReason | undefined;
  if (quote.length <= 240 && text.length <= 120) {
    if (arithmetic.test(text)) reason = 'arithmetic_question';
    else if (standaloneHelp.test(text)) reason = 'needs_context';
    else if (farewell.test(text)) reason = 'social_only';
    else if (keyboardNoise.test(text)) reason = 'unreadable_input';
    else if (consumerWish.test(text)) reason = 'personal_request';
    else {
      const history = versionHistory.exec(text)?.groups;
      if (history && !projectReference.test(`${history.product} ${history.feature}`)) reason = 'general_question';
    }
  }
  if (reason) {
    const start = source.text.indexOf(quote);
    const end = start + quote.length;
    return { outcome: 'held', source, intake: { reason,
      evidence: reason === 'needs_context' ? [] : [{ sourceId: source.id, start, end, clauseStart: start, clauseEnd: end, quote }],
    } };
  }
  const assessed = assessRequest(source, false);
  return 'outcome' in assessed && supportedByGuardedIntake(assessed) &&
    assessed.intake.evidence.every(span => span.quote.length <= 240) ? assessed : { excluded: [] };
}
