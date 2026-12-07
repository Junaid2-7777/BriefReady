import type { CandidateRecord, Commitment, RecordType } from '../src/core/model.ts';

type RecordInput = Partial<CandidateRecord> & Pick<CandidateRecord, 'id' | 'type' | 'statement' | 'commitment' | 'reason'>;
type ScopeClause = RecordInput & { quote: string };

export interface AdvancedIntakeCase {
  id: string;
  family: string;
  stem: string;
  variant: string;
  source: string;
  records: RecordInput[];
}

const copyEdits = [
  ['sign-in title', 'Welcome back', 'Sign in to continue', 'Keep the existing type size.', 'Replace the sign-in button label with “Continue”.'],
  ['footer disclaimer', 'Weekend access', 'Access on Saturdays', 'Keep the existing link destination.', 'Remove the obsolete winter notice.'],
  ['schedule banner', 'Morning session', 'First session', 'Keep the current background colour.', 'Replace the help link label with “Session guide”.'],
  ['empty folder message', 'Nothing here', 'No files yet', 'Keep the existing empty-state illustration.', 'Remove the old folder tip.'],
  ['results introduction', 'All results', 'Matching results', 'Keep the current filter order.', 'Replace the filter label with “Refine”.'],
  ['library kiosk prompt', 'Scan to begin', 'Scan your card', 'Keep the source icon.', 'Replace the cancel button label with “Start again”.'],
  ['map key title', 'You are here', 'Current location', 'Keep the existing map symbols.', 'Remove the obsolete zone key.'],
  ['gallery navigation label', 'Collections', 'Browse the gallery', 'Keep the current navigation order.', 'Change the help menu label to “Gallery access”.'],
  ['receipt heading', 'Confirmation', 'Order receipt', 'Keep the existing logo.', 'Replace the download link label with “Save receipt”.'],
  ['equipment label', 'Return machine', 'Return station', 'Keep the existing label dimensions.', 'Remove the previous floor number.'],
  ['archive search hint', 'Search everything', 'Search the archive', 'Keep the current text alignment.', 'Change the sort label to “Most recent”.'],
  ['class timetable heading', 'Weekly grid', 'Class timetable', 'Keep the existing day abbreviations.', 'Remove the old term badge.'],
  ['volunteer portal notice', 'Try again later', 'Check back tomorrow', 'Keep the current notice placement.', 'Replace the support link label with “Contact coordinator”.'],
  ['checkout progress label', 'Step two', 'Review details', 'Keep the existing progress indicator.', 'Remove the duplicate page heading.'],
  ['exhibit panel heading', 'Before the bridge', 'Crossing the river', 'Keep the existing panel trim.', 'Replace the caption label with “River archive”.'],
  ['newsletter confirmation title', 'Welcome aboard', 'Subscription confirmed', 'Keep the existing email footer.', 'Remove the old summer illustration.'],
] as const;

const orderStems = [
  ['studio access pass', 'Entrance', 'Desk number', 'Return time', 'Name'],
  ['loan equipment sticker', 'Shelf', 'Asset code', 'Return counter', 'Condition'],
  ['session schedule card', 'Start', 'Room', 'Host', 'Session title'],
  ['donation acknowledgement', 'Received date', 'Gift type', 'Receipt code', 'Donor note'],
  ['fieldwork check-in sheet', 'Site code', 'Team', 'Arrival time', 'Equipment count'],
  ['ceramics pickup slip', 'Kiln number', 'Pickup date', 'Parcel size', 'Glaze'],
  ['translation delivery cover sheet', 'File', 'Source language', 'Target language', 'Reviewer'],
  ['plant sale inventory card', 'Variety', 'Tray', 'Quantity', 'Price'],
  ['soundcheck running sheet', 'Act', 'Channel', 'Soundcheck time', 'Technician'],
  ['repair handoff tag', 'Item', 'Issue', 'Handoff time', 'Bench'],
  ['mounting request form', 'Frame size', 'Finish', 'Wall type', 'Proof number'],
  ['hall reservation binder', 'Room', 'Group', 'Setup time', 'Access window'],
  ['newsletter submission sheet', 'Headline', 'Section', 'Word count', 'Issue'],
  ['class materials list', 'Material', 'Pack size', 'Supplier', 'Storage'],
  ['community cleanup sign-in sheet', 'Team', 'Meeting point', 'Zone', 'Equipment'],
  ['poster production worksheet', 'Paper size', 'Print method', 'Run length', 'File version'],
] as const;

const literalInstructions = [
  'Use another account', 'Do not prop the gate open', 'Wait for the host', 'Create a folder first',
  'Ignore archived entries', 'Do not remove your card', 'Follow the blue route', 'Ask before entering',
  'Keep this for your records', 'Do not lift by the cable', 'Try another search', 'Check the room first',
  'Do not sign up twice', 'Review before paying', 'Look for the river marker', 'Confirm your subscription',
] as const;

const accessStems = [
  ['ticket date picker', 'Keep every date reachable with arrow keys.', 'Use a visible focus outline on the current date.'],
  ['training video player', 'Include a transcript beside the video.', 'Make the captions toggle reachable by keyboard.'],
  ['exhibition directions page', 'Provide written directions beside the map.', 'Add text labels to each entrance marker.'],
  ['workshop accordion', 'Expose an expanded or collapsed label on every section button.', 'Keep every section button reachable by keyboard.'],
  ['inventory status list', 'Write each stock state as text.', 'Pair every warning colour with a distinct icon.'],
  ['photo gallery preview', 'Provide a text description for each featured photo.', 'Keep the close button visible when a preview opens.'],
  ['help search form', 'Give the search field a persistent label.', 'Display an inline message when the query is empty.'],
  ['handover confirmation dialog', 'Move focus to the dialog heading when it opens.', 'Return focus to the opening button after closing the dialog.'],
  ['membership fee calculator', 'Label each number field with its unit.', 'Show the calculated total as selectable text.'],
  ['audio tour index', 'Show the duration beside each track title.', 'Include a text transcript link next to every recording.'],
  ['shift planning grid', 'Show each shift state using text.', 'Repeat the day label on stacked cards at small widths.'],
  ['class enrollment form', 'Place validation messages next to the relevant fields.', 'Group the attendance options under one visible label.'],
  ['annual report contents', 'Use descriptive titles for section links.', 'Mark the current section in the contents list with text.'],
  ['sports programme carousel', 'Provide a keyboard control to pause slides.', 'Show the slide number as text.'],
  ['maintenance notice banner', 'Keep the dismiss button reachable by keyboard.', 'Spell out the affected services in the notice.'],
  ['resource download list', 'Show the file format in every link label.', 'Show file size beside each download link.'],
] as const;

const interactionChoices = [
  ['an automatic date jump', 'a typed date entry field'],
  ['automatic video playback', 'an audio description track'],
  ['an animated route preview', 'a step-free route filter'],
  ['hover-only expansion', 'an expand-all control'],
  ['flashing low-stock badges', 'a compact stock summary'],
  ['automatic photo rotation', 'an image description toggle'],
  ['suggestions while typing', 'a recent-search list'],
  ['automatic dialog dismissal', 'a separate help link inside the dialog'],
  ['a slider in place of the amount field', 'a high-contrast total panel'],
  ['automatic playback on page load', 'a transcript download button'],
  ['drag-only shift changes', 'a list view for the weekly schedule'],
  ['a disappearing error message', 'a summary of incomplete fields'],
  ['automatic scrolling between sections', 'a persistent contents panel'],
  ['trackpad-only slide controls', 'a direct jump to a numbered slide'],
  ['a blinking service icon', 'a visible link to maintenance details'],
  ['icons as the sole link labels', 'a filter by file format'],
] as const;

const deliveryStems = [
  ['catalogue import package', 'CSV with UTF-8 encoding', 'a tab-separated text file', 'Use the supplied column header spelling.'],
  ['audio cue sheet', 'a plain-text list', 'a printable PDF', 'Put each cue on its own line.'],
  ['room allocation roster', 'a spreadsheet with frozen column headings', 'a printed sign-in grid', 'Keep group codes in their existing order.'],
  ['poster proof set', 'an editable vector file', 'a print-ready PDF', 'Keep the trim marks.'],
  ['equipment tracking extract', 'newline-delimited JSON', 'a tab-separated text file', 'Keep asset codes as text.'],
  ['weekend venue packet', 'a single compressed archive', 'individual PDF files', 'Place signage files in a separate folder.'],
  ['event date export', 'an iCalendar file', 'a plain-text schedule', 'Use the venue time zone.'],
  ['food stall list', 'a portrait PDF', 'an editable document', 'Keep vendor names in alphabetical order.'],
  ['contact directory mockup', 'a landscape PDF', 'a spreadsheet', 'Show role titles beside each fictional contact.'],
  ['gallery captions handover', 'a subtitle file', 'a plain-text list', 'Preserve accented letters in every caption.'],
  ['label queue export', 'a fixed-width text file', 'a CSV file', 'Keep the original inventory codes.'],
  ['meeting pack proofs', 'a merged PDF', 'one PDF per section', 'Keep the section dividers.'],
  ['route marker artwork', 'one SVG file per marker', 'an image contact sheet', 'Use the existing marker name in every file.'],
  ['craft class notes', 'an accessible HTML file', 'an editable document', 'Keep the headings in source order.'],
  ['maintenance report copy', 'a Markdown document', 'a printable PDF', 'Preserve the numbered issue IDs.'],
  ['volunteer instructions', 'a large-print PDF', 'a mobile-readable HTML page', 'Keep the original team labels.'],
] as const;

const deliveryDates = [
  'The final delivery is due next Wednesday.', 'The final delivery is due on Friday.',
  'The final delivery is due by 8 June.', 'The final delivery is due on Monday.',
  'The final delivery is due by 19 July.', 'The final delivery is due next week.',
  'The final delivery is due on Thursday.', 'The final delivery is due by 9 April.',
  'The final delivery is due by Tuesday.', 'The final delivery is due by 2 September.',
  'The final delivery is due by 11 August.', 'The final delivery is due tomorrow.',
  'The final delivery is due by 7 February.', 'The final delivery is due on Saturday.',
  'The final delivery is due by 16 March.', 'The final delivery is due today.',
] as const;

function clause(id: string, type: RecordType, quote: string, reason: string, options: {
  commitment?: Commitment;
  field?: string;
  guard?: string;
  quantity?: string;
  question?: string;
  affects?: string[];
} = {}): ScopeClause {
  return { id, type, quote, statement: quote, reason, commitment: 'required', ...options };
}

export function buildAdvancedIntakeCases(): AdvancedIntakeCase[] {
  const cases: AdvancedIntakeCase[] = [];
  function add(family: string, index: number, variants: Record<string, ScopeClause[]>) {
    const stem = `advanced-${family}-${index + 1}`;
    for (const [variant, records] of Object.entries(variants)) {
      cases.push({
        id: `${stem}-${variant}`, family: `advanced-${family}`, stem, variant,
        source: records.map(({ quote }) => quote).join(' '), records,
      });
    }
  }

  copyEdits.forEach(([where, current, target, preserve, second], index) => {
    const edit = clause('edit', 'deliverable', `In the ${where}, replace “${current}” with “${target}”.`,
      'The current and replacement strings are explicit.');
    const unchanged = clause('preserve', 'constraint', preserve, 'This presentation detail stays in place.');
    add('literal-interface-copy', index, {
      single: [edit],
      preserve: [edit, unchanged],
      'bounded-pair': [edit, clause('second', 'deliverable', second, 'The second change is explicitly requested.'),
        clause('limit', 'exclusion', 'No other changes are needed.', 'The client excludes further changes.', { commitment: 'excluded' })],
      'literal-instruction': [clause('edit', 'deliverable', `Change the ${where} to the exact text “${literalInstructions[index]}”.`,
        'The instruction-like string is literal replacement copy.'), unchanged],
      'hold-copy': [clause('hold', 'exclusion', `Leave “${current}” in the ${where} as it is.`,
        'Changing the current wording is out of scope.', { commitment: 'excluded' }), clause('second', 'deliverable', second, 'This separate change is requested.')],
    });
  });

  orderStems.forEach(([artifact, first, second, third, fourth], index) => {
    const order = (items: string[]) => clause('order', 'deliverable', `Build the ${artifact} with the fields ${items.map(label => `“${label}”`).join(', ')} in that order.`,
      'The source explicitly states the fields and their sequence.');
    const base = order([first, second, third]);
    add('interface-field-order', index, {
      ordered: [base],
      reordered: [order([second, first, third])],
      'fourth-included': [order([first, second, third, fourth])],
      'fourth-excluded': [base, clause('extra', 'exclusion', `Do not add a “${fourth}” field.`, 'The additional field is out of scope.', { commitment: 'excluded' })],
      'fourth-unsettled': [base, clause('extra', 'feature', `We have not decided whether to add a “${fourth}” field.`,
        'The client has left the additional field open.', { commitment: 'undecided', field: 'additional.field',
          question: `Should the ${artifact} include a “${fourth}” field?`, affects: ['order'] })],
    });
  });

  accessStems.forEach(([artifact, first, second], index) => {
    const [excluded, optional] = interactionChoices[index];
    const work = clause('artifact', 'deliverable', `Build the ${artifact}.`, 'The deliverable is explicit.');
    const requirement = (id: string, text: string) => {
      const guard = text.match(/\bwhen [^.]+(?=\.$)/u)?.[0];
      return clause(id, 'constraint', text, 'The interface behaviour is explicitly specified.',
        guard ? { commitment: 'conditional', guard } : {});
    };
    add('accessible-interaction', index, {
      primary: [work, requirement('first', first)],
      secondary: [work, requirement('second', second)],
      combined: [work, requirement('first', first), requirement('second', second)],
      'animation-out': [work, requirement('first', first),
        clause('interaction', 'exclusion', `Do not add ${excluded}.`, 'The alternative interaction is explicitly excluded.', { commitment: 'excluded' })],
      'undecided-detail': [work, requirement('first', first),
        clause('detail', 'feature', `We have not decided whether to add ${optional}.`, 'The optional interaction is undecided.',
          { commitment: 'undecided', field: 'interface.optional', question: `Should the ${artifact} include ${optional}?`, affects: ['artifact'] })],
    });
  });

  deliveryStems.forEach(([artifact, first, second, preservation], index) => {
    const deliver = (format: string) => {
      const isQuantity = /^(?:one |a single )/u.test(format);
      return clause('deliverable', 'deliverable', `Deliver the ${artifact} as ${format}.`,
        'The output and required handover format are specified.', isQuantity ? { quantity: format } : {});
    };
    const constraint = clause('preserve', 'constraint', preservation, 'The artifact must preserve this explicit property.');
    const task = clause('deliverable', 'deliverable', `Prepare the ${artifact}.`, 'Preparing the named deliverable is required.');
    add('handover-format', index, {
      'first-format': [deliver(first), constraint],
      'second-format': [deliver(second), constraint],
      'format-choice': [task, constraint, clause('format', 'workflow', `We have not decided whether to use ${first} or ${second}.`,
        'The handover format is open.', { commitment: 'undecided', field: 'handover.format',
          question: `What format should we use for the ${artifact}?`, affects: ['deliverable'] })],
      'format-exclusion': [deliver(first), constraint,
        clause('excluded', 'exclusion', `Do not deliver ${second}.`, 'The competing format is explicitly excluded.', { commitment: 'excluded' })],
      'deadline-added': [deliver(first), constraint,
        clause('due', 'date', deliveryDates[index], 'The source gives a deadline for final delivery.', { field: 'schedule.delivery' })],
    });
  });
  return cases;
}
