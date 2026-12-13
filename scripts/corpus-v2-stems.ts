// Public synthetic scenarios only. The key is authored independently of the candidate verifier.
// A and B change one condition, owner, limit, answer or position. M and X share one unrelated ask.
export type Fact = {
  id: string;
  text: string;
  type: 'deliverable' | 'constraint' | 'date' | 'responsibility' | 'exclusion';
  actor: 'builder' | 'client' | null;
  quantity?: string;
  phase?: string;
  guard?: string;
  exception?: string;
  meaning?: string;
};
export type Gap = { id: string; text: string | null; question: string; reason: string };
export type Clause = Fact | Gap | string;
export type Stem = {
  id: string;
  family: string;
  clauses: Clause[];
  edit: Fact | Gap | { move: string; to: number };
  change: string;
  side: string;
  forbidden: string[];
  tags: string[];
  complete?: boolean;
  separator?: string;
  at?: number;
};

type Detail = Omit<Fact, 'id' | 'type' | 'actor' | 'text'>;
const task = (id: string, text: string, detail: Detail = {}): Fact => ({ id, text, type: 'deliverable', actor: 'builder', ...detail });
const limit = (id: string, text: string, detail: Detail = {}): Fact => ({ id, text, type: 'constraint', actor: null, ...detail });
const input = (id: string, text: string): Fact => ({ id, text, type: 'responsibility', actor: 'client' });
const date = (id: string, text: string): Fact => ({ id, text, type: 'date', actor: null });
const omit = (id: string, text: string, phase?: string): Fact => ({ id, text, type: 'exclusion', actor: null, phase });
const gap = (id: string, text: string | null, question: string, reason: string): Gap => ({ id, text, question, reason });

// Internal catalogue notes, deliberately descriptive. The client never requests one task per item.
function catalogue(collection: string, items: string[], locations: string[]) {
  const entries = items.flatMap(item => locations.map(location => `• ${item} — ${location}, ${collection}.`));
  const mid = Math.ceil(entries.length / 2);
  return ['Archive inventory for background only. These are old reference materials.',
    entries.slice(0, mid).join('\n'), entries.slice(mid).join('\n')];
}

const [archive, early, late] = catalogue('library archive', [
  'Oral history transcript', 'Rehearsal photo', 'Technical drawing', 'Audio reel', 'Original score',
  'Lobby postcard', 'Review clipping', 'Stage illustration', 'Seating plan', 'Pencil sketch',
], ['West Street', 'Juniper Hall', 'Orchard Lane', 'East Pier', 'Market Square', 'Harbour Road', 'Slate Hill']);

export const development: Stem[] = [
  {
    id: 'D01', family: 'theatre-handover', tags: ['multi-service', 'guard', 'quantity', 'owner'],
    clauses: [
      task('print', 'Design up to 6 scene cards for our play.', { quantity: 'up to 6 scene cards' }),
      input('names', 'We will supply the cast list.'),
      task('sound', 'Record a spoken introduction only if the director approves the script.', { guard: 'only if the director approves the script' }),
      date('proof', 'Card proofs are due Thursday.'),
    ],
    edit: task('sound', 'Record a spoken introduction.'),
    change: 'Remove the director approval prerequisite for recording.',
    side: 'Separately, which theatre seats should I buy for my parents on Friday?',
    forbidden: ['Six cards as a fixed minimum', 'Thursday as the audio delivery date'],
  },
  {
    id: 'D02', family: 'bakery-stock', tags: ['dashboard', 'phase', 'owner'],
    clauses: [
      task('stock', 'Build a stock dashboard for our bakery.'),
      input('csv', 'We will prepare the opening inventory CSV.'),
      omit('alerts', 'No reorder alerts in phase one.', 'phase one'),
      task('alerts-later', 'Add reorder alerts in phase two.', { phase: 'phase two' }),
    ],
    edit: task('csv', 'You will prepare the opening inventory CSV.'),
    change: 'Transfer CSV preparation from the bakery to the builder.',
    side: 'On a personal note, is sourdough worth the extra cost for my breakfast?',
    forbidden: ['Alerts in phase one', 'A permanent ban on alerts'], at: 2,
  },
  {
    id: 'D03', family: 'kiln-plaque', tags: ['microjob', 'literal', 'unicode'], complete: true,
    clauses: [
      '🏺', task('copy', 'On the kiln plaque replace “Glase” with “Glaze” today.'),
      limit('only', 'Leave everything else unchanged.'),
    ],
    edit: task('copy', 'On the kiln plaque replace “Glase” with “Glaze finish” today.'),
    change: 'Only the replacement text changes.',
    side: 'Which pottery class should I join this weekend?',
    forbidden: ['New artwork', 'Changes outside the specified word'], separator: '\n', at: 0,
  },
  {
    id: 'D04', family: 'archive-map', tags: ['long', 'position', 'multi-service', 'exception'],
    clauses: [
      task('map', 'Draw a walking map of our library branches.'),
      archive, early, limit('except', 'Include every branch except East Pier.', { exception: 'except East Pier' }),
      late, task('tour', 'Write an audio tour for the map.'), date('deadline', 'The finished map is due on 22 March.'),
    ],
    edit: { move: 'except', to: 6 },
    change: 'Move the exception from the middle to the end with all facts unchanged.',
    side: 'Unrelated, should I visit East Pier or Market Square for my holiday?',
    forbidden: ['Listing East Pier on the map', 'Making items from the old catalogue', 'A due date for the audio tour'], separator: '\r\n',
  },
  {
    id: 'D05', family: 'orchard-packing', tags: ['missing', 'print', 'quantity'],
    clauses: [
      task('tags', 'Print the supplied variety tags for our orchard crates.'),
      gap('count', null, 'How many tags should we print?', 'The print quantity determines production cost.'),
      date('handover', 'Deliver the tags on Monday.'),
    ],
    edit: limit('count', 'The print run is exactly 240 tags.', { quantity: 'exactly 240 tags' }),
    change: 'Specify the missing quantity and retire its question.',
    side: 'Do you think I should buy 20 apples or 30 for my picnic?',
    forbidden: ['Rewriting tag copy', 'Using picnic quantities as the print run'], at: 0,
  },
  {
    id: 'D06', family: 'cycle-rental', tags: ['workflow', 'unclear', 'near-miss'],
    clauses: [
      task('portal', 'Create a bike rental portal for our shop.'),
      gap('deposit', 'We have not decided whether to collect a deposit online.', 'How should the portal handle deposits?', 'The answer changes the payment flow.'),
      limit('pickup', 'Only staff can mark a bike as collected.'),
    ],
    edit: omit('deposit', 'Do not collect a deposit online.'),
    change: 'Resolve the open deposit policy as an explicit exclusion.',
    side: 'Separately, should I rent a bike with a £40 deposit for my own trip?',
    forbidden: ['Online deposit collection as a commitment', 'Customer self-confirmation of pickup'], at: 1,
  },
  {
    id: 'D07', family: 'seed-packets', tags: ['guard', 'adjacent', 'multi-service'],
    clauses: [
      task('packet', 'Print 12 seed packets. Printing the seed packets is contingent on nursery approval.',
        { quantity: '12 seed packets', guard: 'contingent on nursery approval' }),
      task('care', 'Write a care guide for the seedlings.'),
    ],
    edit: task('packet', 'Print 12 seed packets.', { quantity: '12 seed packets' }),
    change: 'Remove the second sentence governing printing. Preserve the print count and care guide.',
    side: 'Which seeds should I buy for my balcony garden?',
    forbidden: ['Making the care guide conditional on approval', 'Providing seeds'],
  },
  {
    id: 'D08', family: 'choir-stream', tags: ['unclear', 'multi-service', 'owner'],
    clauses: [
      task('stream', 'Set up a livestream of our choir rehearsal.'),
      gap('replay', 'We are still deciding whether to publish a replay.', 'What should happen to the recording after the stream?', 'Publishing a replay adds post-production work.'),
      input('consents', 'We will collect the singers’ consent forms.'),
    ],
    edit: task('replay', 'Publish a replay after the rehearsal.'),
    change: 'Make replay publication a firm part of the job.',
    side: 'Do you think I should audition for the choir?',
    forbidden: ['Builder responsible for consent forms', 'An agreed recording archive'], at: 1,
  },
  {
    id: 'D09', family: 'hiking-club', tags: ['web', 'quantity', 'exception', 'owner'],
    clauses: [
      task('routes', 'Build a hiking club route directory.'),
      limit('distance', 'Show routes under 10 km except the ridge loop.', { quantity: 'under 10 km', exception: 'except the ridge loop' }),
      input('gpx', 'I will send the GPX tracks.'),
    ],
    edit: limit('distance', 'Show routes up to 10 km except the ridge loop.', { quantity: 'up to 10 km', exception: 'except the ridge loop' }),
    change: 'Include the boundary at exactly 10 km while preserving the named exception.',
    side: 'Should I attempt the 16 km walk this weekend?',
    forbidden: ['Builder to survey routes', 'Using the personal hike as the distance limit'],
  },
  {
    id: 'D10', family: 'record-shop', tags: ['email', 'guard', 'phase'],
    clauses: [
      task('mail', 'Design a welcome email for the record shop.'),
      task('offer', 'Add the voucher only if the rewards scheme renews.', { guard: 'only if the rewards scheme renews' }),
      omit('sms', 'Exclude SMS in the trial.', 'the trial'),
    ],
    edit: task('offer', 'Add the voucher unless the rewards scheme renews.', { guard: 'unless the rewards scheme renews' }),
    change: 'Reverse the condition on the voucher without changing the trial exclusion.',
    side: 'By the way, should I get a record player for home or stick with streaming?',
    forbidden: ['SMS during the trial', 'An unconditional voucher'], at: 0,
  },
  {
    id: 'D11', family: 'pet-portraits', tags: ['photography', 'quantity', 'unclear'],
    clauses: [
      task('shoot', 'Photograph 8 shelter dogs.', { quantity: '8 shelter dogs' }),
      task('files', 'Deliver two edited portraits per dog.', { quantity: 'two edited portraits per dog' }),
      gap('backdrop', 'The backdrop is still undecided.', 'What backdrop should we use?', 'A location shoot and a studio setup require different equipment.'),
    ],
    edit: task('files', 'Deliver two edited portraits in total.', { quantity: 'two edited portraits in total' }),
    change: 'Apply the count to the whole assignment instead of each animal.',
    side: 'Which breed is easiest for me to live with in a flat?',
    forbidden: ['Providing a studio as agreed scope', 'Providing raw files'], at: 2,
  },
  {
    id: 'D12', family: 'workshop-captions', tags: ['long', 'position', 'quantity', 'multi-service'],
    clauses: [
      task('captions', 'Caption our pottery workshop video in English.'),
      ...catalogue('ceramics collection', [
        'Wheel throwing transcript', 'Clay samples photograph', 'Glaze colour chart', 'Firing history notes',
        'Artist biography', 'Kiln brochure', 'Exhibition catalogue', 'Studio membership leaflet', 'Workshop handout',
        'Wall tile photograph', 'Porcelain vase sketch', 'Ceramic frog illustration', 'Tea ceremony instructions',
        'Stoneware stamp drawing', 'Pottery fair programme', 'Throwing wheel diagram', 'Slip casting reference',
      ], ['Rose Alley', 'Summer Wing', 'North Yard', 'Oak Rise', 'Valley Road', 'Old Studio', 'Slate Room', 'Amber Hall', 'Union Wharf']),
      task('index', 'Prepare a chapter index for the video.'),
      limit('width', 'Keep captions to at most 36 characters per line.', { quantity: 'at most 36 characters per line' }),
    ],
    edit: { move: 'width', to: 1 },
    change: 'Move the caption line limit from the tail to the opening paragraph.',
    side: 'Separately, which pottery wheel should I buy for home use?',
    forbidden: ['An index for the archive', 'A limit on the number of chapters'], separator: '\n', at: 0,
  },
  {
    id: 'D13', family: 'language-cards', tags: ['repeated', 'phase', 'multi-service'],
    clauses: [
      task('cards', 'Prepare vocabulary flashcards for the pilot.', { phase: 'the pilot' }),
      omit('audio-pilot', 'No audio clips in the pilot.', 'the pilot'),
      task('audio-course', 'Produce audio clips for the full course.', { phase: 'the full course' }),
    ],
    edit: task('audio-course', 'Produce audio clips for the teacher edition.', { phase: 'the teacher edition' }),
    change: 'Change the release receiving audio while leaving the pilot exclusion intact.',
    side: 'Do I need headphones to listen to audio clips on the bus?',
    forbidden: ['Pilot audio production', 'Permanent exclusion of audio'], at: 2,
  },
  {
    id: 'D14', family: 'museum-quiz', tags: ['workflow', 'owner', 'missing'],
    clauses: [
      task('quiz', 'Create a quiz for the museum touchscreen.'),
      limit('reset', 'Only guides may reset the score.'),
      gap('author', null, 'Who will supply the quiz questions and answers?', 'Writing the questions would change the content workload.'),
    ],
    edit: input('author', 'We will supply the quiz questions and answers.'),
    change: 'Resolve the missing content owner.',
    side: 'What is the highest score I could get in a pub quiz?',
    forbidden: ['Automatic score reset', 'Visitor reset rights'],
  },
  {
    id: 'D15', family: 'cafe-subtitles', tags: ['literal', 'unicode', 'microjob'], complete: true,
    clauses: [
      task('line', 'In the supplied subtitle file change “Cafe\u0301 no. 2” to “Café nº 2”.'),
      limit('bounds', 'Keep every timestamp unchanged.'),
      date('deadline', 'Return the file by noon tomorrow.'),
    ],
    edit: date('deadline', 'Return the file by noon today.'),
    change: 'Advance the return deadline with the same literal Unicode edit.',
    side: '☕ Which café should I visit for lunch today?',
    forbidden: ['Changing cue timing', 'A subtitle translation'], at: 0, separator: '\r\n',
  },
  {
    id: 'D16', family: 'repair-shop', tags: ['web', 'phase', 'unclear', 'guard'],
    clauses: [
      task('form', 'Build a repair estimate form for our phone shop.'),
      task('upload', 'Allow photo uploads only after the visitor consents.', { guard: 'only after the visitor consents' }),
      gap('launch', 'We are unsure when to launch.', 'When should the estimate form launch?', 'Launch timing affects the test window.'),
    ],
    edit: date('launch', 'Launch the estimate form on 8 August.'),
    change: 'Settle the launch date while retaining consent before upload.',
    side: 'Should I repair my phone or buy a new one?',
    forbidden: ['An instant price guarantee', 'Uploads before consent'], at: 1,
  },
  {
    id: 'D17', family: 'sailing-register', tags: ['data', 'exception', 'multi-service'],
    clauses: [
      task('merge', 'Merge the club membership spreadsheets.'),
      limit('skip', 'Leave out expired members except honorary members.', { exception: 'except honorary members' }),
      task('chart', 'Create a chart of active members by harbour.'),
    ],
    edit: limit('skip', 'Leave out expired members except committee members.', { exception: 'except committee members' }),
    change: 'Change which expired membership category survives the merge.',
    side: 'Do you think I should renew my personal sailing membership?',
    forbidden: ['Deleting source files', 'Dropping every expired member'],
  },
  {
    id: 'D18', family: 'studio-invoices', tags: ['context', 'date-role', 'unclear', 'multi-service'],
    clauses: [
      'The old note said “Send the invoices on Friday.”',
      task('template', 'Create a branded invoice template.'),
      task('guide', 'Write a billing guide for our studio.'),
      date('preview', 'The template preview is due Wednesday.'),
      gap('guide-date', 'We have yet to agree the guide delivery date.', 'When do you need the finished billing guide?', 'The preview date governs only the template.'),
    ],
    edit: date('guide-date', 'The finished billing guide is due Saturday.'),
    change: 'Settle the guide deadline without reusing the preview date.',
    side: 'Separately, should I buy a new printer on Wednesday?',
    forbidden: ['Sending invoices', 'A Friday deadline', 'Wednesday as final delivery'], separator: '\n', at: 3,
  },
];

export const trainEligible: Stem[] = [
  {
    id: 'T01', family: 'furniture-restoration', tags: ['owner', 'quantity', 'physical'],
    clauses: [
      task('chairs', 'Reupholster 4 dining chairs.', { quantity: '4 dining chairs' }),
      input('fabric', 'I will supply the velvet.'),
      omit('frame', 'Do not repaint the frames.'),
    ],
    edit: task('fabric', 'You will supply the velvet.'),
    change: 'Move fabric sourcing from the client to the upholsterer.',
    side: 'Which dining table should I buy for my flat?',
    forbidden: ['Frame repainting', 'Producing new chairs'],
  },
  {
    id: 'T02', family: 'rainfall-report', tags: ['data', 'unclear', 'guard'],
    clauses: [
      task('plot', 'Plot the monthly rainfall readings for the farm.'),
      task('forecast', 'Include a trend line only if the series covers twelve months.', { guard: 'only if the series covers twelve months' }),
      gap('format', 'We are undecided about the file format.', 'Which file format do you need for the plot?', 'An editable plot may need its original chart file.'),
    ],
    edit: limit('format', 'Supply the plot as an SVG file.'),
    change: 'Settle the file format.',
    side: 'Do you think it will rain on my walk this afternoon?',
    forbidden: ['A weather forecast', 'A mandatory trend line'], at: 0,
  },
  {
    id: 'T03', family: 'puppet-set', tags: ['multi-service', 'guard', 'adjacent'],
    clauses: [
      task('set', 'Design a puppet stage.'),
      task('rig', 'Install the lighting rig. Installing the lighting rig is conditional on venue access.', { guard: 'conditional on venue access' }),
      date('model', 'Show us the stage model by Tuesday.'),
    ],
    edit: task('rig', 'Install the lighting rig. Installing the lighting rig is conditional on a deposit.', { guard: 'conditional on a deposit' }),
    change: 'Swap site access for a deposit as the installation prerequisite.',
    side: 'Which puppet show should I take my nephew to?',
    forbidden: ['Unconditional rig installation', 'Installation due Tuesday'], at: 1,
  },
  {
    id: 'T04', family: 'journal-cover', tags: ['microjob', 'literal'], complete: true,
    clauses: [
      task('header', 'Change the header “Autum 2025” to “Autumn 2025” on the journal cover today.'),
      limit('only', 'That is the only change.'),
    ],
    edit: task('header', 'Change the header “Autum 2025” to “Autumn 2026” on the journal cover today.'),
    change: 'Update both the spelling and the year in the replacement.',
    side: 'Should I subscribe to a print journal or read online?',
    forbidden: ['An interior layout update', 'Changing the cover image'], at: 0,
  },
  {
    id: 'T05', family: 'florist-handover', tags: ['physical', 'quantity', 'missing'],
    clauses: [
      task('wreaths', 'Assemble 14 dried flower wreaths.', { quantity: '14 dried flower wreaths' }),
      input('flowers', 'We have already supplied the dried flowers.'),
      task('drop', 'Deliver the wreaths to the wedding venue.'),
      gap('address', null, 'Where is the wedding venue?', 'Travel and courier charges depend on the address.'),
    ],
    edit: limit('address', 'The venue is Maple House on Pine Lane in Willow Bay.'),
    change: 'Identify the delivery venue.',
    side: 'Should I buy fresh flowers or dried ones for my room?',
    forbidden: ['Arranging additional bouquets', 'Sourcing the flowers'],
  },
  {
    id: 'T06', family: 'aquarium-tour', tags: ['long', 'position', 'repeated', 'multi-service'],
    clauses: [
      task('story', 'Write the aquarium tour script.'),
      ...catalogue('exhibition store', [
        'Seahorse panel', 'Tank diagram', 'Goby photo', 'Coral reproduction', 'Algae specimen',
        'Crab illustration', 'Starfish mould', 'Feeding schedule', 'Current map', 'Ray silhouette',
      ], ['North Tank', 'Lagoon', 'Shallow Pool', 'Reef Room', 'Estuary', 'Open Water', 'Cove']),
      task('leaflet', 'Design a foldout leaflet for the aquarium tour.'),
      limit('length', 'Keep the tour script under 850 words.', { quantity: 'under 850 words' }),
    ],
    edit: { move: 'length', to: 1 },
    change: 'Move the word cap from the final sentence to the second.',
    side: 'What fish should I keep in my home aquarium?',
    forbidden: ['A leaflet word cap', 'New exhibition panels'], at: 4, separator: '\n',
  },
  {
    id: 'T07', family: 'tailor-fittings', tags: ['physical', 'quantity', 'date-role'],
    clauses: [
      task('jackets', 'Alter the sleeves on three jackets.', { quantity: 'three jackets' }),
      date('fitting', 'The fitting is on 10 June.'),
      date('return', 'Return the jackets by 14 June.'),
    ],
    edit: date('fitting', 'The fitting is on 12 June.'),
    change: 'Reschedule only the fitting.',
    side: 'What colour jacket should I wear to dinner on 14 June?',
    forbidden: ['A new jacket', 'Returning all jackets on fitting day'], at: 2,
  },
  {
    id: 'T08', family: 'seminar-registration', tags: ['web', 'phase', 'owner'],
    clauses: [
      task('checkin', 'Create a seminar check-in page.'),
      input('attendees', 'We will upload the attendee list.'),
      omit('badge', 'No badge printing for the pilot.', 'the pilot'),
    ],
    edit: task('badge', 'Enable badge printing for the pilot.', { phase: 'the pilot' }),
    change: 'Reverse the pilot badge printing decision.',
    side: 'Is a weekend seminar worth attending for fun?',
    forbidden: ['Builder uploads the attendee list', 'A public attendee directory'],
  },
  {
    id: 'T09', family: 'radio-promos', tags: ['audio', 'quantity', 'owner'],
    clauses: [
      task('mix', 'Mix two radio promos for each station.', { quantity: 'two radio promos for each station' }),
      input('jingle', 'We will send our station jingles.'),
      date('mix-date', 'Send the mixes by 18:00 IST Friday.'),
    ],
    edit: task('mix', 'Mix two radio promos across all stations.', { quantity: 'two radio promos across all stations' }),
    change: 'Replace a per-station quantity with an overall total.',
    side: 'Which radio station should I listen to on Friday?',
    forbidden: ['Composing new jingles', 'A fixed number of stations'], at: 0,
  },
  {
    id: 'T10', family: 'restaurant-menu', tags: ['translation', 'exception'],
    clauses: [
      task('translate', 'Translate the restaurant menu into Spanish.'),
      limit('names', 'Keep dish names in English except the daily special.', { exception: 'except the daily special' }),
    ],
    edit: limit('names', 'Keep dish names in English except the desserts.', { exception: 'except the desserts' }),
    change: 'Change which dish names are exempt from the English requirement.',
    side: 'What dessert should I order after lunch?',
    forbidden: ['A total ban on translating dish names', 'Changing menu prices'],
  },
  {
    id: 'T11', family: 'community-podcast', tags: ['multi-service', 'guard', 'owner'],
    clauses: [
      task('edit', 'Edit the neighbourhood podcast interview.'),
      task('transcript', 'Produce a transcript if the guest agrees.', { guard: 'if the guest agrees' }),
      input('recording', 'We will send the recording.'),
    ],
    edit: task('transcript', 'Produce a transcript if the producer agrees.', { guard: 'if the producer agrees' }),
    change: 'Change who must agree to transcription.',
    side: 'Which podcast should I listen to while commuting?',
    forbidden: ['Recording the interview', 'Making editing conditional on transcript consent'], at: 1,
  },
  {
    id: 'T12', family: 'supply-routing', tags: ['workflow', 'unclear', 'owner'],
    clauses: [
      task('tracker', 'Develop a parcel tracking tool for the depot.'),
      gap('close', 'We have not chosen who can close a delivery record.', 'Who should be able to close a delivery record?', 'This determines permissions for closing records.'),
      input('codes', 'We will provide the parcel codes.'),
    ],
    edit: limit('close', 'Only dispatchers may close delivery records.'),
    change: 'Assign closing rights to dispatchers alone.',
    side: 'Can I collect my own parcel after work?',
    forbidden: ['Any visitor may close deliveries', 'The builder generates the codes'], at: 2,
  },
  {
    id: 'T13', family: 'volunteer-certificate', tags: ['microjob', 'literal', 'unicode'], complete: true,
    clauses: [
      '🌟', task('name', 'On the attached certificate replace “Mira P.” with “Míra P.” today.'),
      limit('no-other', 'This is the only edit.'),
    ],
    edit: task('name', 'On the attached certificate replace “Mira P.” with “Mira P!” today.'),
    change: 'Replace the accent correction with a punctuation change.',
    side: 'Where should I volunteer this summer?',
    forbidden: ['A new certificate template', 'An expanded surname'], separator: '\r\n',
  },
  {
    id: 'T14', family: 'craft-market', tags: ['print', 'missing', 'quantity'],
    clauses: [
      task('passes', 'Print 80 wristbands for our craft market.', { quantity: '80 wristbands' }),
      input('file', 'I will supply the print file.'),
      gap('date', null, 'When do the wristbands need to be ready?', 'The print deadline determines whether a rush order is needed.'),
    ],
    edit: date('date', 'The wristbands must be ready on 7 September.'),
    change: 'Add the handover date.',
    side: 'Is 7 September a good day for my personal shopping trip?',
    forbidden: ['Wristband artwork production', 'A confirmed market date'], at: 0,
  },
  {
    id: 'T15', family: 'ferry-announcements', tags: ['audio', 'phase', 'repeated'],
    clauses: [
      task('announce', 'Record the safety announcements for our ferry.'),
      omit('music', 'No background music on the outbound trip.', 'the outbound trip'),
      task('music-back', 'Add background music on the return trip.', { phase: 'the return trip' }),
    ],
    edit: omit('music-back', 'No background music on the return trip.', 'the return trip'),
    change: 'Exclude music on the return trip as well.',
    side: 'Should I take the ferry home or drive?',
    forbidden: ['Outbound music', 'An additional voice language'], at: 2,
  },
  {
    id: 'T16', family: 'cooperative-voting', tags: ['web', 'guard', 'unclear'],
    clauses: [
      task('ballot', 'Build a voting page for the housing cooperative.'),
      task('totals', 'Display vote totals only after the poll closes.', { guard: 'only after the poll closes' }),
      gap('audience', 'We are unsure who should see the totals.', 'Who should see the vote totals?', 'The audience determines access controls on results.'),
    ],
    edit: limit('audience', 'Only members may see the totals.'),
    change: 'Restrict access to the results without changing the timing rule.',
    side: 'Should I join a housing cooperative?',
    forbidden: ['Totals during voting', 'Public results as an agreed feature'],
  },
  {
    id: 'T17', family: 'travel-column', tags: ['context', 'date-role', 'multi-service'],
    clauses: [
      'Last year we used a two-page spread.',
      task('column', 'Write a 600-word travel column.', { quantity: '600-word' }),
      task('illustrate', 'Illustrate a route map for the column.'),
      date('art', 'The map draft is due Thursday.'),
    ],
    edit: date('art', 'The final map is due Thursday.'),
    change: 'Switch the milestone from the draft to the final map.',
    side: 'Should I book my own train tickets on Thursday?',
    forbidden: ['A two-page layout commitment', 'A Thursday deadline for the column'], at: 1,
  },
  {
    id: 'T18', family: 'orchid-stand', tags: ['physical', 'guard', 'owner'],
    clauses: [
      task('stand', 'Construct a display stand for the orchid society.'),
      input('pots', 'The client will supply the flowerpots.'),
      task('canopy', 'Fit a canopy only if the exhibition is outdoors.', { guard: 'only if the exhibition is outdoors' }),
    ],
    edit: task('canopy', 'Fit a canopy only if the exhibition is indoors.', { guard: 'only if the exhibition is indoors' }),
    change: 'Reverse the venue condition on canopy fitting.',
    side: 'Which orchid should I buy for my desk?',
    forbidden: ['Unconditional canopy fitting', 'Builder to purchase pots'],
  },
];
