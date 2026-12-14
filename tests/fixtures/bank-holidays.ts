// Minimal 2026 calendar for deterministic tests. Contains public sector information
// licensed under the Open Government Licence v3.0. https://www.gov.uk/bank-holidays
const january = { date: '2026-01-01', title: 'New Year’s Day', notes: '' };
const december = { date: '2026-12-28', title: 'Boxing Day', notes: 'Substitute day' };

export const calendarFixture = {
  'england-and-wales': { division: 'england-and-wales', events: [january, december] },
  scotland: { division: 'scotland', events: [january, { date: '2026-01-02', title: '2nd January', notes: '' }, december] },
  'northern-ireland': { division: 'northern-ireland', events: [january, { date: '2026-03-17', title: 'St Patrick’s Day', notes: '' }, december] },
};
