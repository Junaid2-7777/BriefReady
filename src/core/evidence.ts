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

function searchView(source: string): SearchView {
  const offsets: Span[] = [];
  let text = '';
  let start = 0;
  for (const character of source) {
    const end = start + character.length;
    const unit = /\s/u.test(character) ? ' ' : (punctuation[character] ?? character).toLowerCase();
    if (unit === ' ' && text.endsWith(' ')) {
      offsets[offsets.length - 1].end = end;
    } else {
      text += unit;
      for (let i = 0; i < unit.length; i += 1) offsets.push({ start, end });
    }
    start = end;
  }
  return { text, offsets };
}

export function normalize(source: string): string {
  return searchView(source).text.trim();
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

export function quoteMatches(source: string, quote: string): Span[] {
  const target = normalize(quote);
  if (!target) return [];
  const view = searchView(source);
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

function trimSpan(source: string, { start, end }: Span): Span {
  const segment = source.slice(start, end);
  return { start: start + (segment.match(/^\s*/u)?.[0].length ?? 0), end: end - (segment.match(/\s*$/u)?.[0].length ?? 0) };
}

function sentenceBoundaries(source: string): number[] {
  const boundaries = [0];
  for (const match of source.matchAll(/\r?\n|\r|[.!?]+[”’"')\]]*(?=\s|$)|;/gu)) {
    const before = source.slice(Math.max(0, match.index - 24), match.index + 1);
    if (match[0] === '.' && /\b(?:e\.g|i\.e|vs|mr|mrs|ms|dr|no|fig|st|prof|sr|jr|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.$/i.test(before)) continue;
    boundaries.push(match.index + match[0].length);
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
  const raw = source.slice(sentence.start, sentence.end);
  const coordinated = /,?\s+(?:(?:but|however|whereas)\s+[, ]*(?!if\b|only\b|unless\b|provided\b|as long\b)|(?:while|and)\s+(?=(?:maybe|perhaps|need to|want to|must|will|should|do not|no)\b|(?:we|i|you|they|staff|clients?|customers?|users?|the (?:staff|client|customer|builder|system))\s+(?:will|won't|will not|would|should|must|need|don't|do not|can|can't|cannot|have|haven't|are|is|supply|provides?|send|confirm)\b))/giu;
  let start = sentence.start;
  let end = sentence.end;
  for (const separator of raw.matchAll(coordinated)) {
    const left = sentence.start + separator.index;
    const right = left + separator[0].length;
    if (left >= quote.end) {
      end = left;
      break;
    }
    if (right <= quote.start) start = right;
  }
  const exception = /\s*,?\s+\b(?:without|excluding|except for|such as|for example|for instance|e\.g\.)(?![\p{L}\p{N}_])/giu;
  for (const separator of raw.matchAll(exception)) {
    const separatorStart = sentence.start + separator.index;
    const pivot = separatorStart + separator[0].search(/\p{L}/u);
    if (quote.start >= pivot && pivot > start && pivot < end) start = pivot;
  }
  return trimSpan(source, { start, end });
}
