import type { CandidateRecord } from '../src/core/model.ts';

export interface StructuredIntakeCase {
  id: string;
  family: string;
  stem: string;
  variant: string;
  source: string;
  records: CandidateRecord[];
}

type Variant = { name: string; records: CandidateRecord[] };

function record(
  id: string, type: CandidateRecord['type'], commitment: CandidateRecord['commitment'],
  quote: string, reason: string, detail: Partial<CandidateRecord> = {},
): CandidateRecord {
  return {
    id, type, commitment, quote, context: quote, statement: quote, reason,
    actor: null, quantity: null, phase: null, guard: null, field: null,
    question: null, affects: [], alternatives: [], ...detail,
  };
}

function task(quote: string): CandidateRecord {
  return record('work', 'deliverable', 'required', quote, 'The client explicitly requests this work.');
}

function cases(family: string, stem: string, variants: Variant[]): StructuredIntakeCase[] {
  return variants.map(({ name, records }) => ({
    id: ['STRUCT', family, stem, name].join('-'), family: 'structured-' + family,
    stem: family + '/' + stem, variant: name, records,
    source: [...new Set(records.flatMap(({ context }) => context === null ? [] : [context]))].join(' '),
  }));
}

const thresholdStems = [
  ['freezer-trays', 'Build the cold-room stock display.', 'the freezer-tray count', 'drops below', '12 trays', '18 trays', 'the refill alert'],
  ['rental-backlog', 'Add the equipment-return queue.', 'the number of overdue returns', 'rises above', '8 returns', '16 returns', 'the counter briefing'],
  ['heater-range', 'Prepare the greenhouse dashboard.', 'the air temperature', 'falls below', '9 degrees Celsius', '11 degrees Celsius', 'the heater warning'],
  ['paper-stock', 'Add the print-room supply monitor.', 'the unallocated poster-paper balance', 'drops below', '20 sheets', '35 sheets', 'the reorder reminder'],
  ['web-latency', 'Add the gallery load-time chart.', 'the median gallery load time', 'rises above', '2 seconds', '3 seconds', 'the speed warning'],
  ['repair-queue', 'Build the repair intake overview.', 'the number of tickets awaiting review', 'rises above', '10 tickets', '15 tickets', 'the triage reminder'],
  ['donation-crates', 'Prepare the food-pantry receiving dashboard.', 'the number of empty donation crates', 'falls below', '3 crates', '6 crates', 'the collection reminder'],
  ['caption-coverage', 'Build the video-library coverage report.', 'the percentage of videos with captions', 'falls below', '80%', '95%', 'the accessibility reminder'],
  ['workshop-vacancies', 'Build a class vacancy report for the studio.', 'the number of open workshop places', 'falls below', '4 places', '8 places', 'the capacity notice'],
  ['filming-budget', 'Add the location filming expense tracker.', 'the committed filming spend', 'rises above', '₹12,000', '₹18,000', 'the spending notice'],
  ['supply-bin', 'Prepare the prop-room stock register.', 'the count of available microphone clips', 'drops below', '9 clips', '14 clips', 'the replenishment reminder'],
  ['transfer-queue', 'Build the archive transfer screen.', 'the age of the oldest unprocessed transfer', 'rises above', '45 minutes', '75 minutes', 'the archive warning'],
  ['translation-backlog', 'Set up tracking for subtitles awaiting review.', 'the number of subtitle files awaiting checks', 'rises above', '20 files', '30 files', 'the review reminder'],
  ['sample-gallery', 'Create the sample gallery maintenance report.', 'the count of missing sample photographs', 'rises above', '5 photographs', '10 photographs', 'the collection notice'],
  ['volunteer-shifts', 'Add a volunteer staffing summary.', 'the number of unfilled weekend shifts', 'rises above', '3 shifts', '7 shifts', 'the staffing notice'],
  ['press-approvals', 'Build the press asset tracking screen.', 'the number of pending release approvals', 'rises above', '4 approvals', '9 approvals', 'the approvals reminder'],
] as const;

function thresholds(): StructuredIntakeCase[] {
  return thresholdStems.flatMap(([stem, work, metric, comparator, first, second, alert]) => {
    const conditional = (guard: string) => record('alert', 'feature', 'conditional', 'Send ' + alert + ' ' + guard + '.',
      'The condition controls when the alert is sent.', { guard });
    const thresholdGuard = 'only if ' + metric + ' crosses the alert threshold';
    const anchoredThreshold = 'Set the alert threshold for ' + metric + ' to ' + first + '.';
    const unsetThreshold = 'The alert threshold for ' + metric + ' remains open.';
    return cases('threshold', stem, [
      { name: 'limit-a', records: [task(work), conditional('only if ' + metric + ' ' + comparator + ' ' + first)] },
      { name: 'limit-b', records: [task(work), conditional('only if ' + metric + ' ' + comparator + ' ' + second)] },
      { name: 'threshold-fixed', records: [task(work), conditional(thresholdGuard),
        record('threshold', 'constraint', 'required', anchoredThreshold, 'The alert trigger has a specified threshold.')] },
      { name: 'threshold-open', records: [task(work), conditional(thresholdGuard),
        record('threshold', 'constraint', 'undecided', unsetThreshold, 'The client leaves the numerical threshold open.', {
          field: 'alert.threshold', question: 'What value should trigger ' + alert + '?', affects: ['alert'],
        })] },
      { name: 'always-notify', records: [task(work), record('alert', 'feature', 'required', 'Send ' + alert + ' after every reporting cycle.',
        'The reporting-cycle cadence is explicitly requested.')] },
      { name: 'omit-notification', records: [task(work), record('alert', 'exclusion', 'excluded', 'Do not send ' + alert + ' after every reporting cycle.',
        'The client explicitly excludes the recurring notification.')] },
    ]);
  });
}

const approvalStems = [
  ['projection-credits', 'Prepare the cinema programme booklet.', 'Publish', 'the projection-team credits', 'the festival manager', 'the cinema owner'],
  ['radio-sampler', 'Produce the community-radio episode page.', 'Publish', 'the radio sampler', 'the producer', 'the station editor'],
  ['repair-instructions', 'Lay out the sewing-machine guide.', 'Print', 'the revised repair instructions', 'the workshop lead', 'the safety editor'],
  ['market-fees', 'Build the craft-market vendor portal.', 'Show', 'the vendor fee schedule', 'the market treasurer', 'the site owner'],
  ['lantern-gallery', 'Design the lantern-walk event page.', 'Include', 'the lantern route photographs', 'the photo coordinator', 'the walk director'],
  ['mosaic-pattern', 'Build the mosaic kit product page.', 'Release', 'the downloadable mosaic pattern', 'the illustrator', 'the kit producer'],
  ['rental-contract', 'Prepare the costume-rental handout.', 'Include', 'the rental agreement summary', 'the costume lead', 'the hall manager'],
  ['riverside-signs', 'Design the riverside wayfinding signs.', 'Print', 'the quay access diagram', 'the site supervisor', 'the wayfinding lead'],
  ['audit-appendix', 'Lay out the annual facilities report.', 'Publish', 'the building inspection appendix', 'the facilities director', 'the report editor'],
  ['rooftop-mural', 'Prepare a planning deck for the rooftop mural.', 'Include', 'the artist proposal sketches', 'the studio owner', 'the mural curator'],
  ['accessibility-notes', 'Prepare the concert rehearsal guide.', 'Distribute', 'the backstage accessibility notes', 'the venue manager', 'the stage lead'],
  ['railway-exhibit', 'Create the model-railway exhibit guide.', 'Include', 'the timetable facsimile', 'the archive custodian', 'the exhibit coordinator'],
  ['training-guide', 'Produce the new volunteer handbook.', 'Share', 'the training recording', 'the shift lead', 'the volunteer coordinator'],
  ['cookbook-text', 'Design the community recipe booklet.', 'Print', 'the introduction from the café', 'the recipe editor', 'the café owner'],
  ['pitch-video', 'Build the seed-fund pitch room.', 'Show', 'the prototype walkthrough video', 'the product owner', 'the demo producer'],
  ['school-exhibit', 'Lay out a school ceramics exhibition catalogue.', 'Publish', 'the selected catalogue illustrations', 'the art teacher', 'the exhibition editor'],
] as const;

function approvals(): StructuredIntakeCase[] {
  return approvalStems.flatMap(([stem, work, verb, item, primary, backup]) => {
    const action = verb + ' ' + item;
    const condition = (approver: string) => {
      const guard = 'only if ' + approver + ' approves ' + item;
      const context = action + ' ' + guard + '.';
      const scoped = record('secondary', 'feature', 'conditional', context, 'The source names the approver and the material requiring approval.', { guard });
      const gate = record('approval', 'workflow', 'undecided', guard, 'Approval is a prerequisite and its outcome is open.', {
        statement: 'Whether ' + approver + ' has approved ' + item + ' is open.', context,
        field: 'prerequisite.approval', question: 'Has ' + approver + ' approved ' + item + '?', affects: ['secondary'],
      });
      return { scoped, gate };
    };
    const primaryCondition = condition(primary);
    const backupCondition = condition(backup);
    const completed = primary.charAt(0).toUpperCase() + primary.slice(1) + ' has already approved ' + item + '.';
    // The question shares the conditional clause, so render each authored source clause once.
    return cases('approval', stem, [
      { name: 'unconditional', records: [task(work),
        record('secondary', 'feature', 'required', action + '.', 'The client expressly requests the additional item.')] },
      { name: 'excluded', records: [task(work),
        record('secondary', 'exclusion', 'excluded', 'Do not ' + action.toLowerCase() + '.', 'The additional item is explicitly excluded.')] },
      { name: 'decision-open', records: [task(work),
        record('secondary', 'workflow', 'undecided', 'We are still discussing whether to ' + action.toLowerCase() + '.',
          'The client has not made this decision.', {
            field: 'supplementary.scope', question: 'Should we ' + action.toLowerCase() + '?', affects: ['work'],
          })] },
      { name: 'primary-gate', records: [task(work), primaryCondition.scoped, primaryCondition.gate] },
      { name: 'alternate-gate', records: [task(work), backupCondition.scoped, backupCondition.gate] },
      { name: 'settled-primary-gate', records: [task(work), primaryCondition.scoped,
        record('approval', 'constraint', 'required', completed, 'The named approver has already cleared the specific material.')] },
    ]);
  });
}

const releaseStems = [
  ['waitlist-sms', 'Build the pottery wheel reservation portal.', 'text reminders for waitlisted learners'],
  ['wholesale-prices', 'Prepare the stockist catalogue.', 'wholesale prices in search results'],
  ['studio-calendar', 'Add an availability overview to the lighting studio portal.', 'weekend rental slots'],
  ['route-elevation', 'Build an itinerary page for cycling tours.', 'route elevation downloads'],
  ['market-perks', 'Create the farmers market membership page.', 'voucher redemptions'],
  ['catering-payments', 'Add a quote-request form to the catering site.', 'online payments for tasting deposits'],
  ['clinic-feedback', 'Build a feedback mailbox for the therapy collective.', 'anonymous rating attachments'],
  ['reading-list', 'Create a community book swap portal.', 'recommendations from shop sponsors'],
  ['ceramics-commission', 'Build a ceramic commissions dashboard.', 'overseas shipping estimates'],
  ['music-catalogue', 'Design the independent label release guide.', 'downloadable cover variants'],
  ['venue-tours', 'Add a venue tour planner for the public garden.', 'tours outside opening hours'],
  ['archive-checkout', 'Prepare the archive catalogue kiosk.', 'self-service file exports'],
  ['donation-rules', 'Build the theatre patron intake form.', 'recurring donation enrollment'],
  ['gallery-sponsors', 'Create the mural walk brochure site.', 'partner branding on the route diagram'],
  ['audio-tours', 'Develop the sculpture trail page.', 'offline audio downloads'],
  ['maker-reservations', 'Create an equipment status board for the fabrication lab.', 'after-hours tool reservations'],
] as const;

function releases(): StructuredIntakeCase[] {
  return releaseStems.flatMap(([stem, work, feature]) => cases('release', stem,
    [['pilot', 'during the pilot'], ['launch', 'at launch']].flatMap(([phase, words]) => [
      { name: phase + '-required', records: [task(work), record('scope', 'feature', 'required',
        'Include ' + feature + ' ' + words + '.', 'The feature is in scope for the named phase.', { phase })] },
      { name: phase + '-excluded', records: [task(work), record('scope', 'exclusion', 'excluded',
        'No ' + feature + ' ' + words + '.', 'The feature is excluded for the named phase.', { phase })] },
      { name: phase + '-open', records: [task(work), record('scope', 'workflow', 'undecided',
        'We have not decided whether to include ' + feature + ' ' + words + '.', 'The client leaves this phase decision open.', {
          phase, field: 'rollout.feature', question: 'Should ' + feature + ' be available ' + words + '?', affects: ['work'],
        })] },
    ])));
}

const handoffStems = [
  ['museum-map', 'Create the museum navigation kiosk.', 'the final floor map', 'the editable map drawings', 'the revised room legend', 'the curator clears the drawings'],
  ['repair-coupons', 'Lay out the bicycle repair discount cards.', 'the discount terms', 'the original coupon layouts', 'the revised coupon dates', 'the manager clears the promotion'],
  ['bakery-catalogue', 'Build the wholesale bread catalogue.', 'the product photograph pack', 'the bakery logo sketches', 'the revised allergen table', 'the kitchen lead clears the ingredient text'],
  ['student-radios', 'Prepare the after-school radio guide.', 'the episode programme', 'the raw speaker recordings', 'the revised programme names', 'the editor clears the programme'],
  ['canal-signage', 'Design the canal walk signage.', 'the access route illustrations', 'the trail survey drawings', 'the revised route labels', 'the site lead clears the updated route'],
  ['festival-email', 'Build the lantern festival email template.', 'the signed-off sponsor wording', 'the reference image sheet', 'the revised stage timetable', 'the event manager clears the changes'],
  ['calligraphy-kit', 'Design the calligraphy demo workbook.', 'the printable letter practice sheets', 'the paper swatch scans', 'the revised instruction panels', 'the tutor clears the worksheet'],
  ['supply-fair', 'Prepare the school supplies fair map.', 'the confirmed stall locations', 'the planning spreadsheet', 'the revised stall key', 'the caretaker clears the amended plan'],
  ['tasting-menu', 'Create the orchard tasting menu.', 'the fruit variety descriptions', 'the heading typography samples', 'the revised tasting prices', 'the orchard lead clears the new prices'],
  ['bookbinding', 'Update the bookbinding enrolment page.', 'the instructor profile', 'the workshop room photographs', 'the revised class admissions copy', 'the instructor clears the new terms'],
  ['watercolour-guide', 'Create a mobile guide for the watercolour exhibition.', 'the artwork selection', 'the exhibition reference sketches', 'the revised artist credits', 'the curator clears the credit changes'],
  ['alumni-news', 'Lay out the alumni volunteer newsletter.', 'the volunteer interview text', 'the source interview audio', 'the revised mailing name list', 'the newsletter editor clears the new list'],
  ['puppet-portal', 'Build the puppet repair request portal.', 'the sample repair photographs', 'the existing form drawings', 'the revised collection instructions', 'the weekend lead clears the changes'],
  ['bicycle-tour', 'Design a weekend cycling tour leaflet.', 'the route handoff note', 'the course elevation files', 'the revised meeting directions', 'the route leader checks the departure point'],
  ['community-fund', 'Build the community fundraising widget.', 'the sponsor attribution list', 'the existing campaign artwork', 'the revised description of the funding use', 'the treasurer clears the update'],
  ['instrument-collection', 'Prepare the instrument library checkout sheet.', 'the complete asset list', 'the raw condition notes', 'the updated borrower instructions', 'the collection lead clears the revised procedure'],
] as const;

function handoffs(): StructuredIntakeCase[] {
  return handoffStems.flatMap(([stem, work, finalAsset, workingAsset, revisedAsset, gate]) =>
    cases('ownership', stem, [['client', 'I'], ['builder', 'You']].flatMap(([actor, speaker]) => {
      const supply = (verb: string, item: string, commitment: 'required' | 'conditional', guard: string | null = null) =>
        record('handoff', 'responsibility', commitment, speaker + ' will ' + verb + ' ' + item + (guard ? ' ' + guard : '') + '.',
          'The source identifies the owner of this handoff.', { actor, guard, field: 'input.owner' });
      return [
        { name: actor + '-final-supply', records: [task(work), supply('provide', finalAsset, 'required')] },
        { name: actor + '-source-delivery', records: [task(work), supply('send', workingAsset + ' to the shared folder', 'required')] },
        { name: actor + '-conditional-revision', records: [task(work), supply('upload', revisedAsset, 'conditional', 'only if ' + gate)] },
      ];
    })));
}

const copyStems = [
  ['garden-admission', 'the greenhouse entry button', 'Ask before entering', 'Show your season pass', 'web banner proofs', 4],
  ['tool-locker', 'the tool locker status label', 'Return before closing', 'Await staff pickup', 'locker signs', 3],
  ['cinema-marquee', 'the matinee banner headline', 'Next reel at noon', 'Quiet matinee this week', 'wide banner crops', 6],
  ['ferry-signage', 'the boarding info card title', 'Start from the riverside gate', 'Show this pass after boarding', 'boarding cards', 8],
  ['tapestry-catalogue', 'the weaving section caption', 'Samples only', 'Loom notes from the collection', 'catalogue spreads', 12],
  ['clay-workshop', 'the kiln handbook heading', 'New firing slots', 'Wait for staff approval', 'handbook covers', 3],
  ['mural-planning', 'the artwork proof watermark', 'For layout discussion only', 'Client review copy', 'image proofs', 5],
  ['walking-tour', 'the route-end sign', 'Ask the coordinator first', 'Meet the guide here', 'sign layouts', 7],
  ['museum-quiet-space', 'the museum sensory-room notice', 'Two visitors at a time', 'Ring the bell on arrival', 'large-print notices', 9],
  ['seed-subscriptions', 'the seed library card button', 'No payment needed', 'Renew after harvest', 'card designs', 4],
  ['retail-bags', 'the reuse kiosk change button', 'Keep the bag', 'Leave the bag here', 'kiosk mockups', 4],
  ['fabric-portfolio', 'the fabric swatch collection label', 'Archive • Cotton studies', 'Archive • Mixed fibres', 'swatch cards', 11],
  ['downtown-stall', 'the evening market badge label', 'Pay later?', 'Rain date agreed', 'badge proofs', 6],
  ['piano-studio', 'the waiting area information heading', 'Please come in', 'Knock before entering', 'portrait notices', 2],
  ['audio-timeline', 'the oral history clip label', 'Maya’s first rehearsal', 'Notes from the orchestra', 'timeline cards', 10],
  ['glassworks-orders', 'the collection form subtitle', 'Pickup: window 2', 'Pickup: entrance B', 'form screenshots', 5],
] as const;

function exactCopy(): StructuredIntakeCase[] {
  return copyStems.flatMap(([stem, element, first, second, artifacts, count]) =>
    cases('literal-copy', stem, [['copy-a', first], ['copy-b', second]].flatMap(([copy, literal]) =>
      [['exact', 'exactly'], ['ceiling', 'up to'], ['minimum', 'at least']].map(([bound, wording]) => {
        const quantity = wording + ' ' + count + ' ' + artifacts;
        return { name: copy + '-' + bound, records: [
          task('Set ' + element + ' to “' + literal + '”.'),
          record('export', 'deliverable', 'required', 'Export ' + quantity + '.', 'The quantity and its comparison are explicitly stated.', { quantity }),
        ] };
      }))));
}

const bookingStems = [
  ['weaving-looms', 'a loom slot for open studio', 'the loom slot'],
  ['language-clubs', 'a seat for weekend conversation practice', 'the language-club seat'],
  ['practice-suites', 'a band rehearsal room', 'the rehearsal-room booking'],
  ['mascot-costumes', 'a mascot fitting appointment', 'the fitting appointment'],
  ['plot-surveys', 'a community garden survey slot', 'the garden survey slot'],
  ['tour-cycles', 'a bicycle for the heritage ride', 'the bicycle reservation'],
  ['sewing-labs', 'a workshop sewing-machine slot', 'the sewing-machine slot'],
  ['critique-rooms', 'a portfolio critique appointment', 'the portfolio appointment'],
  ['slipcasting', 'a plaster mould for a class', 'the mould reservation'],
  ['reading-nooks', 'a reading nook at the night library', 'the reading nook reservation'],
  ['library-booths', 'a migration interview recording booth', 'the recording-booth booking'],
  ['orchard-benches', 'a seat for the orchard demonstration', 'the orchard demonstration seat'],
  ['open-skate', 'a place in an open-skate session', 'the skate session place'],
  ['garden-barrows', 'a wheelbarrow for the volunteer shift', 'the wheelbarrow reservation'],
  ['photography-labs', 'a darkroom for contact printing', 'the darkroom booking'],
  ['hall-practice', 'a slot for organ practice', 'the organ practice slot'],
] as const;

function booking(): StructuredIntakeCase[] {
  return bookingStems.flatMap(([stem, item, decision]) => {
    const work = record('work', 'feature', 'required', 'Let customers reserve ' + item + ' online.',
      'The client explicitly asks for online reservations.', { actor: 'customer' });
    return cases('booking-authority', stem, [['staff', 'Staff'], ['system', 'The system']].flatMap(([actor, subject]) => [
      { name: actor + '-only', records: [work, record('authority', 'constraint', 'required',
        'Only ' + subject.toLowerCase() + ' can confirm ' + decision + '.', 'The source limits confirmation authority to this actor.',
        { actor, field: 'confirmation.authority' })] },
      { name: actor + '-excluded', records: [work, record('authority', 'exclusion', 'excluded',
        subject + ' must not confirm ' + decision + '.', 'The request prohibits this actor from confirming.',
        { actor, field: 'confirmation.authority' })] },
      { name: actor + '-open', records: [work, record('authority', 'workflow', 'undecided',
        'We have not decided whether ' + subject.toLowerCase() + ' can confirm ' + decision + '.',
        'Confirmation authority is still open for this actor.', {
          actor, field: 'confirmation.workflow', question: 'Should ' + subject.toLowerCase() + ' be able to confirm ' + decision + '?', affects: ['work'],
        })] },
    ]));
  });
}

const deadlineStems = [
  ['rehearsal-video', 'the bell choir teaser video', 'the edit preview', 'Tuesday', 'Friday', 'Sunday'],
  ['vinyl-directory', 'the independent record shop directory', 'the list page proof', 'Monday', 'Thursday', 'Saturday'],
  ['weathering-guide', 'a miniature painting guide', 'the sample spread proof', 'Wednesday', 'Friday', 'Monday'],
  ['zine-orders', 'the zine preorder portal', 'the order screen mockup', 'Tuesday', 'Thursday', 'Sunday'],
  ['volunteer-kiosk', 'the parks volunteer registration kiosk', 'the registration flow wireframe', 'Monday', 'Friday', 'Saturday'],
  ['furniture-swatch', 'the furniture finishes brochure', 'the swatch page proof', 'Wednesday', 'Saturday', 'Monday'],
  ['atrium-flyer', 'the atrium performance flyer', 'the print proof', 'Tuesday', 'Saturday', 'Sunday'],
  ['food-truck-tour', 'the food truck tour announcement', 'the draft announcement', 'Monday', 'Wednesday', 'Friday'],
  ['venue-map', 'the river festival entrance map', 'the map draft', 'Thursday', 'Saturday', 'Monday'],
  ['costume-index', 'the costume sharing inventory', 'the inventory interface mockup', 'Tuesday', 'Thursday', 'Saturday'],
  ['tool-cabinet', 'the garden tool checkout form', 'the checkout form proof', 'Wednesday', 'Friday', 'Monday'],
  ['ceramic-brochure', 'the kiln hire brochure', 'the layout proof', 'Monday', 'Thursday', 'Saturday'],
  ['mezzanine-guide', 'the mezzanine access guide', 'the proof of the directions', 'Tuesday', 'Friday', 'Sunday'],
  ['bike-festival', 'the bike festival landing page', 'the sign-up flow mockup', 'Wednesday', 'Saturday', 'Monday'],
  ['science-cart', 'the mobile science exhibit reservation sheet', 'the initial reserve form proof', 'Monday', 'Wednesday', 'Saturday'],
  ['paper-trail', 'the book fair discovery trail programme', 'the preview booklet proof', 'Tuesday', 'Thursday', 'Sunday'],
] as const;

function deadlines(): StructuredIntakeCase[] {
  return deadlineStems.flatMap(([stem, deliverable, proof, reviewDay, handoffDay, launchDay]) => {
    const roles = [
      { id: 'proof', field: 'schedule.review', settled: 'Send ' + proof + ' by ' + reviewDay + '.',
        open: 'The date for ' + proof + ' is to follow.', question: 'When do you need ' + proof + '?' },
      { id: 'delivery', field: 'schedule.delivery', settled: 'Deliver the final files by ' + handoffDay + '.',
        open: 'The deadline for the final files is to follow.', question: 'When do you need the final files?' },
      { id: 'launch', field: 'schedule.launch', settled: 'Go live on ' + launchDay + '.',
        open: 'The launch date is to follow.', question: 'When should this go live?' },
    ];
    const work = task('Prepare ' + deliverable + '.');
    const toDate = (role: typeof roles[number], open: boolean) =>
      record(role.id, 'date', open ? 'undecided' : 'required', open ? role.open : role.settled,
        open ? 'Only this milestone timing remains open.' : 'This date applies to the named milestone.',
        { field: role.field, question: open ? role.question : null, affects: open ? ['work'] : [] });
    return cases('deadline-roles', stem, [
      { name: 'all-settled', records: [work, ...roles.map(role => toDate(role, false))] },
      ...roles.map(open => ({ name: open.id + '-open', records: [work, ...roles.map(role => toDate(role, role === open))] })),
      { name: 'proof-and-final-open', records: [work, ...roles.map(role => toDate(role, role.id !== 'launch'))] },
      { name: 'proof-and-launch-open', records: [work, ...roles.map(role => toDate(role, role.id !== 'delivery'))] },
    ]);
  });
}

const repeatedStems = [
  ['gallery-annotations', 'Build the digital drawing room.', 'browse the curator annotations'],
  ['workshop-waivers', 'Set up the soldering workshop registration form.', 'download the workshop waiver'],
  ['plant-donations', 'Create a plant-donation catalogue for the community greenhouse.', 'print the plant transfer labels'],
  ['tasting-notes', 'Build the sensory training library.', 'open the tasting reference notes'],
  ['trader-passes', 'Prepare the flea market trader portal.', 'replace the stallholder arrival note'],
  ['study-pod-rings', 'Create the study pod availability board.', 'view the maintenance calendar'],
  ['training-attendance', 'Develop the volunteer briefing dashboard.', 'view the rehearsal attendance summary'],
  ['ride-inventory', 'Build the neighborhood ride inventory screen.', 'open the fleet maintenance sheet'],
  ['trail-photos', 'Set up a trail committee media library.', 'download the trail photography proof'],
  ['ceramic-composition', 'Build the pottery clay mix catalogue.', 'print the firing temperature card'],
  ['auditorium-key', 'Prepare the stage access control panel.', 'open the backstage key signoff sheet'],
  ['orchard-rotation', 'Build the autumn harvest volunteer board.', 'browse the orchard tool rotation'],
  ['library-lending', 'Prepare a lending app for the local comics library.', 'download the loan history report'],
  ['printshop-order', 'Add a dashboard for the printshop delivery partners.', 'edit the paper finish annotation'],
  ['boat-rehearsal', 'Build the river parade operations page.', 'view the boat order diagram'],
  ['coaching-bundle', 'Prepare the practice video subscription site.', 'export the rehearsal cue sheet'],
] as const;

function repeatedQuotes(): StructuredIntakeCase[] {
  return repeatedStems.flatMap(([stem, work, quote]) =>
    cases('repeated-quote', stem, ['staff-first', 'customers-first'].flatMap(order => {
      const first = order === 'staff-first' ? 'staff' : 'customers';
      const second = first === 'staff' ? 'customers' : 'staff';
      const primary = record('pilot', 'feature', 'required', quote, 'The pilot clause enables the capability for this actor.', {
        statement: 'During the pilot, ' + first + ' can ' + quote + '.',
        context: 'During the pilot, ' + first + ' can ' + quote + '.',
        actor: first === 'staff' ? 'staff' : 'customer', phase: 'pilot',
      });
      return (['required', 'excluded', 'undecided'] as const).map(commitment => {
        const context = {
          required: 'At launch, ' + second + ' can ' + quote + '.',
          excluded: 'At launch, ' + second + ' must not ' + quote + '.',
          undecided: 'We have not decided whether ' + second + ' can ' + quote + ' at launch.',
        }[commitment];
        const secondary = record('launch', commitment === 'excluded' ? 'exclusion' : commitment === 'undecided' ? 'workflow' : 'feature',
          commitment, quote, 'The launch clause controls this occurrence of the repeated capability.', {
            statement: context, context, actor: second === 'staff' ? 'staff' : 'customer', phase: 'launch',
            field: 'rollout.access', question: commitment === 'undecided' ? 'Should ' + second + ' be able to ' + quote + ' at launch?' : null,
            affects: [],
          });
        return { name: order + '-' + commitment, records: [task(work), primary, secondary] };
      });
    })));
}

export function buildStructuredIntakeCases(): StructuredIntakeCase[] {
  return [...thresholds(), ...approvals(), ...releases(), ...handoffs(), ...exactCopy(), ...booking(), ...deadlines(), ...repeatedQuotes()];
}
