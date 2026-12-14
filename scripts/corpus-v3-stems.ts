// Fictional public development cases. Only a single clause changes between A and B.
// The advisory question is independent of the commission even when it uses the same vocabulary.
import type { Clause, Fact, Gap, Stem } from './corpus-v2-stems.ts';

type Domain = 'software' | 'architecture' | 'vehicle-procurement' | 'general';
type Detail = Omit<Fact, 'id' | 'type' | 'actor' | 'text'>;
type Options = Pick<Stem, 'at' | 'complete' | 'separator'>;
export type Scenario = Stem & { domain: Domain; field: string };

const work = (id: string, text: string, details: Detail = {}): Fact =>
  ({ id, text, type: 'deliverable', actor: 'builder', ...details });
const supply = (id: string, text: string, details: Detail = {}): Fact =>
  ({ id, text, type: 'responsibility', actor: 'client', ...details });
const limit = (id: string, text: string, details: Detail = {}): Fact =>
  ({ id, text, type: 'constraint', actor: null, ...details });
const exclude = (id: string, text: string, phase?: string): Fact =>
  ({ id, text, type: 'exclusion', actor: null, phase });
const date = (id: string, text: string): Fact => ({ id, text, type: 'date', actor: null });
const ask = (id: string, text: string | null, question: string, reason: string): Gap =>
  ({ id, text, question, reason });

function domainGroup(domain: Domain) {
  return (id: string, field: string, family: string, clauses: Clause[], edit: Fact | Gap,
    change: string, side: string, forbidden: string, options: Options = {}): Scenario => {
    const tags = new Set([domain, field, 'near-miss']);
    for (const clause of [...clauses, edit]) {
      if (typeof clause === 'string') tags.add('background');
      else if ('question' in clause) tags.add(clause.text ? 'unclear' : 'missing');
      else {
        tags.add(clause.type);
        for (const key of ['quantity', 'phase', 'guard', 'exception'] as const) if (clause[key]) tags.add(key);
      }
    }
    return { id, domain, field, family, clauses, edit, change, side, forbidden: [forbidden], tags: [...tags], ...options };
  };
}

const software = domainGroup('software');
const architecture = domainGroup('architecture');
const vehicles = domainGroup('vehicle-procurement');
const general = domainGroup('general');

export const scenarios: Scenario[] = [
  software('S01', 'frontend', 'gallery-grid', [
    work('grid', 'Rebuild the gallery grid in React.'),
    limit('columns', 'Show 4 columns on desktop.', { quantity: '4 columns' }),
    limit('phone', 'Use a single column on phones.', { quantity: 'a single column' }),
    supply('pictures', 'Our team will supply the images.'),
  ], limit('columns', 'Show at most 4 columns on desktop.', { quantity: 'at most 4 columns' }),
  'Change the fixed desktop count to a ceiling.', 'Which phone should I buy for my own photos?',
  'Using the desktop column count on phones', { at: 2 }),

  software('S02', 'frontend', 'checkout-focus', [
    work('focus', 'Fix keyboard focus when the checkout drawer closes.'),
    'We already have a desktop test suite.',
    work('tests', 'Add mobile tests only if the QA lead approves.', { guard: 'only if the QA lead approves' }),
    exclude('theme', 'Leave the store theme unchanged.'),
  ], work('tests', 'Add mobile tests.'),
  'Remove approval for adding mobile tests.', 'Separately, what keyboard should I get for my piano lessons?',
  'Rebuilding the desktop test suite', { separator: '\n' }),

  software('S03', 'backend', 'receipt-worker', [
    work('queue', 'Move receipt delivery into a background worker.'),
    limit('retries', 'Retry failed deliveries up to 3 times.', { quantity: 'up to 3 times' }),
    ask('delay', null, 'How long should the worker wait between retries?', 'The retry count gives no delay.'),
    exclude('archive', 'Skip historical receipts.'),
  ], limit('retries', 'Retry failed deliveries once.', { quantity: 'once' }),
  'Replace the retry ceiling with one retry.', 'Where can I find a receipt for my old headphones?',
  'Reprocessing the previous receipt archive', { at: 0 }),

  software('S04', 'backend', 'library-loans', [
    work('rules', 'Implement loan renewals on the library server.'),
    limit('cap', 'Allow 2 renewals per book except for reserved titles.', { quantity: '2 renewals per book', exception: 'except for reserved titles' }),
    supply('list', 'We will compile the reserved titles list.'),
  ], work('list', 'Compile the reserved titles list for us.'),
  'Transfer list preparation to the contractor.', 'What book should I read on my holiday?',
  'Applying the renewal allowance to reserved books'),

  software('S05', 'api', 'route-endpoint', [
    work('route', 'Build a read-only endpoint for bus departures.'),
    limit('size', 'Return 25 departures per page.', { quantity: '25 departures per page' }),
    ask('format', 'We could use JSON or XML.', 'Should the endpoint return JSON or XML?', 'The response format is undecided.'),
  ], limit('format', 'Return JSON only.'),
  'Settle the response format without changing pagination.', 'Which bus should I take to the museum on Sunday?',
  'Adding write access to the timetable', { at: 1 }),

  software('S06', 'api', 'parcel-notifications', [
    work('hook', 'Send a webhook when a parcel is collected.'),
    supply('sample', 'We will provide 2 sample payloads.', { quantity: '2 sample payloads' }),
    exclude('return', 'No return notifications in the pilot.', 'pilot'),
  ], work('return', 'Send return notifications in the pilot.', { phase: 'pilot' }),
  'Include the formerly excluded pilot event.', 'How much does a parcel weigh if it contains two paperback books?',
  'Asking the implementer to make both sample payloads', { separator: '\n' }),

  software('S07', 'mobile', 'offline-garden', [
    work('app', 'Build an Android field journal for our gardeners.'),
    'The allotments have patchy mobile coverage.',
    work('offline', 'Cache notes offline for phase one.', { phase: 'phase one' }),
    work('photos', 'Enable photo sync in phase two.', { phase: 'phase two' }),
    ask('sync', null, 'When should the app upload the photos?', 'The phase specifies delivery order but leaves the sync trigger open.'),
  ], work('photos', 'Enable photo sync in phase one.', { phase: 'phase one' }),
  'Move only photo sync to the first release.', 'Unrelated, which journal should I buy for my own sketches?',
  'Promising an iOS app', { at: 1 }),

  software('S08', 'mobile', 'ios-label', [
    work('label', 'In the iOS trip picker, replace “Next stop” with “Where should I go?”'),
    limit('scope', 'This label is the entire job.'),
  ], work('label', 'In the iOS trip picker, replace “Next stop” with “Where can I go?”'),
  'Change the quoted replacement question.', 'Where should I go for my winter break?',
  'Treating the words inside the label as travel advice', { complete: true }),

  software('S09', 'data-engineering', 'grain-import', [
    work('load', 'Import the grain co-op’s weekly CSVs into the warehouse.'),
    limit('rows', 'Keep every row except cancelled orders.', { exception: 'except cancelled orders' }),
    supply('map', 'We will supply a column map.'),
  ], limit('rows', 'Keep every row including cancelled orders.'),
  'Keep cancelled rows too.', 'Should I buy rice in bulk for my kitchen?',
  'Assigning column mapping to the importer', { at: 0, separator: '\n' }),

  software('S10', 'data-analysis', 'venue-occupancy', [
    work('summary', 'Create a monthly occupancy report for our venues.'),
    'Our accountants use calendar months.',
    ask('basis', 'We might count bookings or occupied seats.', 'Should occupancy use bookings or seats?', 'Group bookings make these measures different.'),
    date('review', 'The first draft is due Tuesday.'),
  ], limit('basis', 'Measure occupancy by occupied seats.'),
  'Select seats as the unit of analysis.', 'By the way, how many seats are there in a double kayak?',
  'Making Tuesday the final delivery deadline', { at: 1 }),

  software('S11', 'devops', 'staging-pipeline', [
    work('pipeline', 'Configure a build pipeline for the staging environment.'),
    work('deploy', 'Deploy to staging only after the test suite passes.', { guard: 'only after the test suite passes' }),
    exclude('prod', 'Do not change production.'),
  ], work('deploy', 'Deploy to staging only after the release manager signs off.', { guard: 'only after the release manager signs off' }),
  'Replace the test gate with release approval.', 'What is the difference between stage acting and film acting?',
  'Rolling the build out to production', { separator: '\n' }),

  software('S12', 'devops', 'service-metrics', [
    work('graph', 'Set up a latency chart for the ticketing service.'),
    limit('window', 'Keep measurements for 14 days.', { quantity: '14 days' }),
    supply('labels', 'We will provide the service labels.'),
    exclude('alerts', 'Leave paging alerts out of this release.', 'this release'),
  ], limit('window', 'Keep measurements for 30 days.', { quantity: '30 days' }),
  'Extend data retention without moving the release.', 'How many days should I spend in the mountains?',
  'Interpreting retention as the implementation deadline', { at: 2 }),

  software('S13', 'database', 'member-migration', [
    work('move', 'Migrate the chess club directory to PostgreSQL.'),
    limit('active', 'Move active members only.'),
    ask('key', null, 'Which field identifies a member across duplicate entries?', 'Merging duplicates needs a matching rule.'),
    exclude('photos', 'Do not transfer profile pictures.'),
  ], limit('active', 'Move both current and former members.'),
  'Include former members in the transfer.', 'Which chess opening would suit me as a beginner?',
  'Migrating profile photos', { at: 0 }),

  software('S14', 'quality-assurance', 'reservation-regression', [
    work('suite', 'Write 6 browser tests for meeting room reservations.', { quantity: '6 browser tests' }),
    limit('browsers', 'Run them in Chromium only.'),
    supply('rooms', 'We will prepare the room fixtures.'),
  ], limit('browsers', 'Run them in Chromium and Firefox.'),
  'Increase browser coverage without doubling the authored test count.', 'Which browser should I install on my home laptop?',
  'Counting one authored test per execution', { separator: '\n' }),

  software('S15', 'embedded', 'greenhouse-display', [
    work('firmware', 'Update the greenhouse display firmware.'),
    limit('period', 'Refresh the temperature every 10 seconds.', { quantity: 'every 10 seconds' }),
    work('humidity', 'Display humidity only if a humidity sensor is fitted.', { guard: 'only if a humidity sensor is fitted' }),
  ], work('humidity', 'Display humidity.'),
  'Make the humidity display unconditional.', 'What temperature is it in the tropics in May?',
  'Supplying or installing a new humidity sensor', { at: 1 }),

  software('S16', 'machine-learning', 'ticket-classifier', [
    work('score', 'Evaluate our existing ticket classifier on a labelled sample.'),
    supply('sample', 'We will supply 300 tickets.', { quantity: '300 tickets' }),
    exclude('train', 'No retraining in this evaluation.', 'this evaluation'),
    ask('metric', 'The lead suggested precision or recall.', 'Which metric should decide acceptance?', 'The lead proposed alternatives without choosing one.'),
  ], limit('metric', 'Use recall to decide acceptance.'),
  'Choose recall as the acceptance metric.', 'What does a ticket to the planetarium usually cost?',
  'Training a replacement classifier', { separator: '\n' }),

  architecture('A01', 'residential-design', 'courtyard-options', [
    work('plans', 'Draw 2 courtyard house layouts for our plot.', { quantity: '2 courtyard house layouts' }),
    supply('survey', 'We will supply the site survey.'),
    exclude('permit', 'Exclude permit drawings from this stage.', 'this stage'),
  ], work('plans', 'Draw up to 2 courtyard house layouts for our plot.', { quantity: 'up to 2 courtyard house layouts' }),
  'Make two layouts a maximum.', 'Should I buy a house with a courtyard for my family?',
  'Preparing the survey or the permit package', { at: 1 }),

  architecture('A02', 'interior-architecture', 'reading-room', [
    work('interior', 'Produce a furniture plan for the reading room.'),
    'The existing shelves are fixed to the north wall.',
    work('lights', 'Add a lighting plan only if the board approves the layout.', { guard: 'only if the board approves the layout' }),
    date('layout', 'The furniture plan is due Friday.'),
  ], work('lights', 'Add a lighting plan.'),
  'Remove the approval requirement for lighting.', 'Separately, which reading lamp should I buy for my bedroom?',
  'Applying the furniture deadline to the lighting plan', { separator: '\n' }),

  architecture('A03', 'building-survey', 'warehouse-drawings', [
    work('survey', 'Measure our warehouse.'),
    work('draw', 'Draw the existing floor plan.'),
    limit('omit', 'Include every room except the cold store.', { exception: 'except the cold store' }),
    ask('format', null, 'Which drawing format should we deliver?', 'A measured plan may be needed as a drawing file or a print.'),
  ], limit('omit', 'Include every room including the cold store.'),
  'Bring the cold store into the survey.', 'How cold is a typical ice rink?',
  'Designing a replacement warehouse', { at: 0 }),

  architecture('A04', 'bim', 'school-model', [
    work('model', 'Model the school extension in Revit.'),
    supply('base', 'Our architect will prepare the base model.'),
    work('phase', 'Model the atrium in phase two.', { phase: 'phase two' }),
    exclude('old', 'Do not model the old classrooms.'),
  ], work('base', 'Prepare the base model for our architect.'),
  'Change responsibility for the base model.', 'Is Revit worth learning for my hobby?',
  'Including the existing classrooms', { at: 2 }),

  architecture('A05', 'landscape', 'roof-garden', [
    work('garden', 'Create a planting plan for the roof garden.'),
    limit('zones', 'Cover 3 planting zones.', { quantity: '3 planting zones' }),
    ask('palette', 'We are torn between herbs and native grasses.', 'Should the planting scheme use herbs or native grasses?', 'The client has not settled the plant palette.'),
  ], limit('palette', 'Use native grasses only.'),
  'Choose native grasses.', 'What herbs can I grow on my kitchen windowsill?',
  'Buying or planting the plants', { separator: '\n' }),

  architecture('A06', 'visualisation', 'arcade-render', [
    work('views', 'Render 3 daylight views of the arcade.', { quantity: '3 daylight views' }),
    supply('model', 'We will send the model on Monday.'),
    work('night', 'Produce a night view only after approval of the daylight set.', { guard: 'only after approval of the daylight set' }),
  ], work('night', 'Produce a night view with the daylight set.'),
  'Deliver the night view alongside the daylight views.', 'How late can I visit the pier on Monday?',
  'Setting Monday as the rendering deadline', { at: 1 }),

  vehicles('V01', 'fleet-sourcing', 'courier-vans', [
    work('quotes', 'Source written quotes for 4 delivery vans for our courier fleet.', { quantity: '4 delivery vans' }),
    limit('terms', 'Compare leases over 36 months.', { quantity: '36 months' }),
    exclude('order', 'Do not place an order.'),
  ], limit('terms', 'Compare leases over 24 months.', { quantity: '24 months' }),
  'Shorten the comparison period.', 'Should I buy a van for my own weekend trips?',
  'Ordering vans on the client’s behalf', { at: 0 }),

  vehicles('V02', 'procurement-advice', 'pool-car-options', [
    work('shortlist', 'Prepare a shortlist of 3 cars for our staff pool.', { quantity: '3 cars' }),
    limit('power', 'Only consider electric cars.'),
    ask('budget', null, 'What is the maximum price per car?', 'The client gave no spending limit.'),
  ], limit('power', 'Consider electric and hybrid cars.'),
  'Widen the permitted vehicle types.', 'I want to buy a car. Which one should I get for my commute?',
  'Buying any of the shortlisted vehicles', { separator: '\n' }),

  vehicles('V03', 'dealer-services', 'dealership-booking', [
    work('site', 'Build a test-drive booking page for our dealership.'),
    supply('slots', 'Our staff will supply the time slots.'),
    exclude('payment', 'No deposits at launch.', 'launch'),
  ], work('payment', 'Collect deposits at launch.', { phase: 'launch' }),
  'Change the launch deposit policy.', 'Which car should I buy?',
  'Treating the dealership project as a personal car purchase', { at: 1 }),

  vehicles('V04', 'purchase-approval', 'cargo-bikes', [
    work('order', 'Order 6 cargo bikes for our depot only after written approval.', { quantity: '6 cargo bikes', guard: 'only after written approval' }),
    supply('addresses', 'We will supply the delivery addresses.'),
    exclude('gear', 'Leave accessories out of the order.'),
  ], work('order', 'Order 6 cargo bikes for our depot.', { quantity: '6 cargo bikes' }),
  'Remove the order approval condition.', 'Should I buy a cargo bike for the school run?',
  'Adding accessories to the order'),

  vehicles('V05', 'tender-evaluation', 'shuttle-bids', [
    work('matrix', 'Score the shuttle bus bids in a comparison table.'),
    supply('bids', 'We will send 5 bids by Wednesday.', { quantity: '5 bids' }),
    date('table', 'The table is due Friday.'),
    ask('weights', 'Cost or capacity could take priority.', 'Should cost or passenger capacity carry more weight?', 'The score depends on the ranking priority.'),
  ], limit('weights', 'Rank capacity ahead of cost.'),
  'Set the evaluation priority.', 'Should I take the shuttle or walk to my hotel?',
  'Using Wednesday as the deadline for the comparison', { at: 2 }),

  vehicles('V06', 'buyer-research', 'used-car-report', [
    work('report', 'I need you to prepare a used-motorcycle comparison report for my brother.'),
    limit('costs', 'Compare running costs over 5 years.', { quantity: '5 years' }),
    supply('list', 'I will supply the shortlist.'),
  ], work('list', 'Prepare the shortlist for me.'),
  'Assign the shortlist to the report writer.', 'I want to buy a car for my family.',
  'Treating the comparison as permission to buy a motorcycle', { separator: '\n' }),

  general('G01', 'translation', 'audio-guide', [
    work('guide', 'Translate the castle audio guide into Marathi.'),
    limit('names', 'Translate every heading except the royal names.', { exception: 'except the royal names' }),
    supply('script', 'We will supply the English script.'),
  ], limit('names', 'Translate every heading including the royal names.'),
  'Include royal names in translation.', 'Which language should I learn for my holiday in Iceland?',
  'Recording the audio guide', { at: 1 }),

  general('G02', 'event-planning', 'conference-schedule', [
    work('agenda', 'Draft a two-day conference agenda.', { quantity: 'two-day' }),
    limit('slots', 'Plan 4 talks per day.', { quantity: '4 talks per day' }),
    exclude('travel', 'Do not book travel.'),
  ], limit('slots', 'Plan 4 talks in total.', { quantity: '4 talks in total' }),
  'Replace a daily quota with a total.', 'Where should I go on my next vacation?',
  'Booking flights for speakers', { at: 0 }),

  general('G03', 'graphic-design', 'adoption-banner', [
    work('banner', 'Replace the shelter banner headline with “Should I adopt a cat?”'),
    limit('scope', 'Change only this headline.'),
  ], work('banner', 'Replace the shelter banner headline with “Should I adopt a dog?”'),
  'Change the quoted animal.', 'Should I adopt a kitten for my daughter?',
  'Answering the headline as an independent request', { complete: true, separator: '\n' }),

  general('G04', 'catering', 'gallery-supper', [
    work('menu', 'Prepare a vegetarian supper menu for our gallery opening.'),
    'The gallery only has a small kitchen.',
    work('samples', 'Arrange a tasting only if the curator requests one.', { guard: 'only if the curator requests one' }),
    ask('guests', null, 'How many guests should the menu serve?', 'Quantities depend on attendance.'),
  ], work('samples', 'Arrange a tasting.'),
  'Make the tasting a firm deliverable.', 'What should I eat for dinner tonight?',
  'Providing a full catering service at the event', { at: 1 }),

  general('G05', 'accounting-support', 'stall-reconciliation', [
    work('books', 'Reconcile the market stall receipts for April.'),
    supply('csv', 'We will export the bank records.'),
    exclude('tax', 'Leave tax filing out.'),
  ], work('books', 'Reconcile the market stall receipts for May.'),
  'Change the accounting month.', 'When does the farmers market open?',
  'Filing a tax return', { separator: '\n' }),

  general('G06', 'education', 'chess-lesson', [
    work('lesson', 'Write a chess lesson for our school club.'),
    ask('level', 'Some pupils are beginners and others already compete.', 'Which experience level should the lesson target?', 'The class description names two different skill levels.'),
    work('sheet', 'Include a practice sheet with 8 positions.', { quantity: '8 positions' }),
  ], limit('level', 'Aim the lesson at beginners.'),
  'Choose the intended level.', 'Which chess clock should I buy for my own tournaments?',
  'Teaching the lesson in person', { at: 0 }),

  general('G07', 'editorial', 'travel-caption', [
    work('caption', 'Change the photo caption from “Harbor” to “Harbour ⚓”.'),
    limit('scope', 'No other text needs changing.'),
  ], work('caption', 'Change the photo caption from “Harbor” to “Old Harbour 🚢”.'),
  'Revise the caption wording and icon.', 'Which ferry should I take for my day trip?',
  'Changing every occurrence in the article', { complete: true }),

  general('G08', 'market-research', 'coffee-interviews', [
    work('study', 'Summarise 12 interviews about our coffee packaging.', { quantity: '12 interviews' }),
    supply('audio', 'We will send recordings on Tuesday.'),
    work('quotes', 'Include customer quotes only if consent is recorded.', { guard: 'only if consent is recorded' }),
    date('draft', 'The draft is due Friday.'),
  ], exclude('quotes', 'Exclude customer quotes.'),
  'Exclude even consented quotes.', 'What coffee beans should I buy for my own espresso machine?',
  'Conducting new interviews or promising a Tuesday draft', { at: 2, separator: '\n' }),
];
