type ExcerptDefinition = {
  path: string;
  topic: string;
  description: string;
  ranges: readonly (readonly [firstLinePrefix: string, lastLinePrefix: string])[];
};

// The bounds name reviewed lines. The surrounding sections include administrative records.
const excerpts: readonly ExcerptDefinition[] = [
  {
    path: 'docs/02-round-1-proposal/BriefReady_Round1_Crashout.md',
    topic: 'original proposal',
    description: 'Excerpts from all nine pages of the original proposal. Includes the planned experience, figures in text, proposed architecture, development plan, evaluation and requirement map. The selection omits roster and contact fields, external sources and acknowledgments.',
    ranges: [
      ['### 1 · Our understanding of the problem statement', 'The feature is named.'],
      ['### 2 · Users affected, their needs, and the setting', '**Setting.** One pasted message'],
      ['### WORKED EXAMPLE · One message, six records, one question', '**Why:** both builds must agree'],
      ['### 3 · Our proposed solution and its distinctive value', '**Figure 2 · Proposed interface.**'],
      ['### 4 · The complete product workflow', '**Outside the Round 2 build:**'],
      ['### 6 · Technology stack, and why each choice fits', 'If the model call fails, times out, is refused or returns an incomplete response,'],
      ['### 6 · CONTINUED · The hardest technical problem', '- **A person decides.**'],
      ['### 8 · Development plan across Rounds 1, 2 and 3', '**Figure 6 · Three rounds.**'],
      ['**Exit condition.** A judge opens the website', '**Exit condition.** A judge opens the website'],
      ['### 8 · CONTINUED · Round 3: three proposed improvements', 'Accept requests that mix two languages in one message,'],
      ['### FOR THE JUDGE · Where each required item is answered', '| 10 | Future scope after the event |'],
    ],
  },
  {
    path: 'docs/03-product/README.md',
    topic: 'product requirements',
    description: 'The team’s design interpretation, six-step workflow, status rules and ten promised features. The external organiser crosswalk and sharing link are omitted.',
    ranges: [
      ['# BriefReady product specification', "The checklist's builder deliverables come from supported commitments."],
      ['1. One-paste intake with persistent access', 'Round 2 excludes accounts, saved project history'],
    ],
  },
  {
    path: 'docs/03-product/worked-cases.md',
    topic: 'worked examples',
    description: 'The authored class-booking pair, undecided payment and complete-control expectations. The separate organiser illustration and its document link are omitted.',
    ranges: [
      ['# Worked examples and expected review behaviour', 'The phrase “pay online” occurs verbatim.'],
      ['## A fully specified request', 'The proposal calls for a control whose relevant deliverables,'],
    ],
  },
  {
    path: 'docs/03-product/architecture-and-evidence.md',
    topic: 'proposed architecture',
    description: 'The planned browser, backend, model boundary, record fields, verification sequence, privacy and open implementation choices. The historical account-resource update is omitted.',
    ranges: [
      ['# Review architecture and evidence checks', 'The browser sends a pasted request to the backend.'],
      ['## Proposed review record', '| How will basic Round 2 ordering progress'],
    ],
  },
  {
    path: 'docs/05-decisions-and-history/ranked-20.md',
    topic: 'historical alternatives',
    description: 'The original internal shortlist, pitches, paper scores and stress tests for all twenty ideas. The administrative introduction and suggested submission plan are omitted.',
    ranges: [
      ['## The 20 best ideas, ranked', '| **20. Who Changed This Promise?'],
    ],
  },
  {
    path: 'docs/07-execution/event-playbook.md',
    topic: 'delivery rehearsal',
    description: 'The team’s planned short walkthrough, technical route, final-round extension, seven rehearsal tests and handoff packet. Timing allocations are rehearsal targets. The event notices and filing channel details are omitted.',
    ranges: [
      ['## 3. Prepare a self-guided demonstration', 'For a five-minute final walkthrough,'],
      ['## 4. Rehearse against the release candidate', '| REH-07 · Independent use |'],
      ['| Artifact | Round 2 content | Round 3 addition or replacement |', '**Evidence record shape.**'],
    ],
  },
  {
    path: 'branding/README.md',
    topic: 'visual identity',
    description: 'The visual identity, logo inventory and geometry, color palette, typography, and landing-film production notes. The external editing link is omitted.',
    ranges: [
      ['# BriefReady visual identity', '**Scope you can trace.**'],
      ['## Logo files', 'The landing-page film is rendered from'],
    ],
  },
];

export const excerptSources = excerpts.map(({ path, topic, description }) => ({ path, topic, description }));

export function projectExcerpt(path: string, text: string): string {
  const source = excerpts.find((entry) => entry.path === path);
  if (!source) throw new Error(`Unknown project excerpt: ${path}`);

  const lines = text.replace(/\r\n?/gu, '\n').split('\n');
  function locate(prefix: string): number {
    const first = lines.findIndex((line) => line.startsWith(prefix));
    if (first < 0 || lines.some((line, index) => index > first && line.startsWith(prefix))) {
      throw new Error(`Expected one excerpt boundary in ${path}: ${prefix}`);
    }
    return first;
  }

  const passages = source.ranges.map(([first, last]) => {
    const start = locate(first);
    const end = locate(last);
    if (end < start) throw new Error(`Reversed excerpt boundaries in ${path}: ${first}`);
    return lines.slice(start, end + 1).join('\n');
  });
  return passages.join('\n\n[…]\n\n') + '\n';
}
