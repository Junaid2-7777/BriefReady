import { candidate, sourceOf } from './candidates.ts';

export const hedgeReplay = {
  id: 'undecided-payment',
  source: sourceOf('Build the booking page. We haven’t decided whether customers can pay online.'),
  candidates: { records: [
    candidate({ id: 'booking-page', type: 'deliverable', statement: 'Build the booking page.', quote: 'Build the booking page.' }),
    candidate({ id: 'payment', statement: 'Let customers pay online.', quote: 'customers can pay online', actor: 'customers', field: 'payment', question: 'Should customers be able to pay online?' }),
  ] },
};

export const abstentionReplay = {
  id: 'unlocatable-analytics',
  source: sourceOf('Build a booking page. Do not collect payment at launch.', 2),
  candidates: { records: [
    candidate({ id: 'booking-page', type: 'deliverable', statement: 'Build a booking page.', quote: 'Build a booking page.' }),
    candidate({ id: 'analytics', statement: 'Add visitor analytics.', quote: 'visitor analytics', field: 'analytics' }),
  ] },
};
