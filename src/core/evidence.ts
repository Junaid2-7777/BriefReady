interface Span {
  start: number;
  end: number;
}

interface SearchView {
  text: string;
  offsets: Span[];
}

const punctuation: Record<string, string> = {
  '‘': "'", '’': "'", 'ʼ': "'", '“': '"', '”': '"', '«': '"', '»': '"',
  '–': '-', '—': '-',
};
const graphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const quotedContent = /"[^"\r\n]*"|“[^”\r\n]*”|`[^`\r\n]+`|(?<![\p{L}\p{N}])['‘][^'’\r\n]+['’](?![\p{L}\p{N}])/gu;

export function quotedWording(value: string): string[] {
  return Array.from(value.matchAll(quotedContent), ([quote]) => quote);
}

export function withoutQuotedContent(value: string): string {
  return value.replace(quotedContent, (quotation) => ' '.repeat(quotation.length));
}

function fold(source: string, offsets?: Span[]): string {
  let text = '';
  let start = 0;
  const needsComposition = graphemes !== null && source !== source.normalize('NFC');
  const units = needsComposition ? Array.from(graphemes.segment(source), ({ segment }) => segment) : source;
  for (const character of units) {
    const end = start + character.length;
    const canonical = needsComposition ? character.normalize('NFC') : character;
    const unit = /^\s+$/u.test(canonical) ? ' ' : (punctuation[canonical] ?? canonical).toLowerCase();
    if (unit === ' ' && text.endsWith(' ')) {
      if (offsets) offsets[offsets.length - 1].end = end;
    } else {
      text += unit;
      if (offsets) for (let i = 0; i < unit.length; i += 1) offsets.push({ start, end });
    }
    start = end;
  }
  return text;
}

export function normalize(source: string): string {
  return fold(source).trim();
}

function searchView(source: string): SearchView {
  const offsets: Span[] = [];
  return { text: fold(source, offsets), offsets };
}

function isWord(character: string): boolean {
  return /[\p{L}\p{N}\p{M}_]/u.test(character);
}

function isBoundary(source: string, index: number): boolean {
  if (index === 0 || index === source.length) return true;
  const before = Array.from(source.slice(Math.max(0, index - 2), index)).at(-1) ?? '';
  const after = String.fromCodePoint(source.codePointAt(index) ?? 0);
  return !isWord(before) || !isWord(after);
}

function matchesIn(view: SearchView, quote: string): Span[] {
  const target = normalize(quote);
  if (!target) return [];
  const matches: Span[] = [];
  let index = view.text.indexOf(target);
  while (index !== -1) {
    const stop = index + target.length;
    if (isBoundary(view.text, index) && isBoundary(view.text, stop)) {
      matches.push({ start: view.offsets[index].start, end: view.offsets[stop - 1].end });
    }
    index = view.text.indexOf(target, index + 1);
  }
  return matches;
}

export function quoteMatches(source: string, quote: string): Span[] {
  return matchesIn(searchView(source), quote);
}

export function indexEvidence(source: string) {
  const view = searchView(source);
  return { find: (quote: string) => matchesIn(view, quote), passages: sentences(source) };
}

function trimSpan(source: string, { start, end }: Span): Span {
  const segment = source.slice(start, end);
  return { start: start + (segment.match(/^\s*/u)?.[0].length ?? 0), end: end - (segment.match(/\s*$/u)?.[0].length ?? 0) };
}

function sentenceBoundaries(source: string): number[] {
  const boundaries = [0];
  const unquoted = withoutQuotedContent(source);
  for (const match of source.matchAll(/\r?\n|\r|[.!?]+[”’"')\]]*(?=\s|$)|;/gu)) {
    const before = source.slice(Math.max(0, match.index - 24), match.index + 1);
    if (match[0] === '.' && /\b(?:e\.g|i\.e|vs|mr|mrs|ms|dr|no|fig|st|prof|sr|jr|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.$/i.test(before)) continue;
    const end = match.index + match[0].length;
    if (unquoted[match.index] === ' ' && (!/[”’"')\]]$/u.test(match[0]) || /^\s+\p{Ll}/u.test(source.slice(end)))) continue;
    boundaries.push(end);
  }
  if (boundaries.at(-1) !== source.length) boundaries.push(source.length);
  return boundaries;
}

export function sentences(source: string): Span[] {
  const bounds = sentenceBoundaries(source);
  return bounds.slice(1)
    .map((end, index) => trimSpan(source, { start: bounds[index], end }))
    .filter((span) => span.start < span.end);
}

export function enclosingSpan(source: string, quote: Span, spans = sentences(source)): Span {
  let start = spans.find((span) => span.end > quote.start)?.start ?? quote.start;
  let end = spans.find((span) => span.end >= quote.end)?.end ?? quote.end;
  start = Math.min(start, quote.start);
  end = Math.max(end, quote.end);

  const after = spans.find((span) => span.start >= end);
  const afterText = after && normalize(source.slice(after.start, after.end));
  if (after && afterText && /^(?:only (?:if|when|after|once)|unless|provided that|but only (?:if|when|after|once))\b/u.test(afterText)) {
    end = after.end;
  }
  return trimSpan(source, { start, end });
}

export function narrowClause(source: string, sentence: Span, quote: Span): Span {
  // Keep offsets and word boundaries while hiding conjunctions inside literal copy.
  const raw = source.slice(sentence.start, sentence.end).replace(quotedContent, (literal) => '\uFFFC'.repeat(literal.length));
  const subject = String.raw`(?:we|i|you|they|staff|clients?|customers?|users?|(?:the|our|your|their|my)(?:\s+(?!(?:if|when|once|unless|before|after|or|and|who|which|that|with)\b)[\p{L}\p{M}-]+){1,3})`;
  const predicate = String.raw`(?:will|won't|would|should|must|need|don't|do not|can|can't|cannot|have|haven't|are|is|supply|provides?|send|confirm|handles?|owns?)\b`;
  const namedClause = subject + '\\s+' + predicate;
  const coordinated = new RegExp([
    String.raw`,?\s+(?:but|however|whereas)\s+[, ]*(?!if\b|only\b|unless\b|provided\b|as long\b)`,
    String.raw`,?\s+(?:while|and)\s+(?=(?:maybe|perhaps|separately|independently|need to|want to|must|will|should|do not|no)\b|` + namedClause + ')',
    String.raw`,\s+(?=` + namedClause + ')',
  ].join('|'), 'giu');
  let start = sentence.start;
  let end = sentence.end;
  for (const separator of raw.matchAll(coordinated)) {
    if (/^,\s+$/u.test(separator[0]) && !/^(?:please )?(?:build|create|design|develop|deliver|prepare|print|produce|update)\b/iu.test(raw)) continue;
    const left = sentence.start + separator.index;
    const right = left + separator[0].length;
    if (left >= quote.end) {
      end = left;
      break;
    }
    if (right <= quote.start) start = right;
  }
  // Narrow the negative object only when the quote is on that side of the
  // boundary. A quote on the affirmative side keeps the entire restriction.
  const exception = /\s*,?\s+\b(?:without|excluding|except(?: for)?|such as|for example|for instance|e\.g\.)(?![\p{L}\p{N}_])|(?:,|[–—-]|\bwith)\s+(?<no>no)\s+(?!(?:later|more|fewer|less|sooner|earlier|longer|other)\s+than\b|matter\b)/giu;
  for (const separator of raw.matchAll(exception)) {
    const separatorStart = sentence.start + separator.index;
    const pivot = separatorStart + separator[0].search(separator.groups?.no ? /\bno\b/iu : /\p{L}/u);
    // An exception to a prohibition is not an independently prohibited object.
    if (/\bexcept\b/iu.test(separator[0]) &&
      /\b(?:leave out|skip|omit|exclude|do not|without|no)\b/iu.test(raw.slice(start - sentence.start, separator.index))) continue;
    if (quote.start >= pivot && pivot > start && pivot < end) start = pivot;
  }
  return trimSpan(source, { start, end });
}
