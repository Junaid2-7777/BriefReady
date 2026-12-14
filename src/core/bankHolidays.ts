export const regions = {
  'england-and-wales': 'England and Wales',
  'scotland': 'Scotland',
  'northern-ireland': 'Northern Ireland',
} as const;
export type Region = keyof typeof regions;
export type HolidaySelection = { region: Region; date: string };
export const calendarUrl = 'https://www.gov.uk/bank-holidays';
export const calendarTtlMs = 15 * 60 * 1000;
export type HolidayMatch = { title: string; substitute: boolean };
export type HolidayResult = HolidaySelection & {
  status: 'found' | 'no-listed-match' | 'outside-coverage';
  source: { publisher: 'GOV.UK'; url: typeof calendarUrl; observedAt: string };
  matches: HolidayMatch[];
};

export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/u.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value);
}

export function isTitle(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 160 && !!value.trim() && !/[<>\p{Cc}\p{Cf}]/u.test(value);
}

export function isSelection(input: unknown): input is HolidaySelection {
  return !!input && typeof input === 'object' && Object.keys(input).length === 2 &&
    'region' in input && typeof input.region === 'string' && Object.hasOwn(regions, input.region) &&
    'date' in input && isDate(input.date);
}

export function isHolidayResult(input: unknown, selected: HolidaySelection): input is HolidayResult {
  if (!input || typeof input !== 'object') return false;
  const { region, date, status, source, matches } = input as Partial<HolidayResult>;
  return region === selected.region && date === selected.date && source?.publisher === 'GOV.UK' &&
    source.url === calendarUrl && typeof source.observedAt === 'string' && Number.isFinite(Date.parse(source.observedAt)) &&
    new Date(source.observedAt).toISOString() === source.observedAt &&
    Array.isArray(matches) && matches.length <= 4 &&
    matches.every(item => isTitle(item?.title) && typeof item.substitute === 'boolean') &&
    (status === 'found' ? matches.length > 0 : (status === 'no-listed-match' || status === 'outside-coverage') && !matches.length);
}
