// The oracle starts from these facts. It does not read or call the verifier.
const actions = [
  { field: 'booking-confirmation', text: 'confirm a booking' },
  { field: 'page-publication', text: 'publish a page' },
  { field: 'receipt-delivery', text: 'send a receipt' },
] as const;

const actors = ['staff', 'system'] as const;
const phases = ['pilot', 'wider launch'] as const;
const modalities = ['required', 'excluded', 'conditional', 'undecided'] as const;
const prerequisite = 'the client approves the wording';

export const logoControl = 'The client will supply the logo.';

type WorldFact = {
  action: (typeof actions)[number];
  actor: (typeof actors)[number];
  phase: (typeof phases)[number];
  modality: (typeof modalities)[number];
};

const renderings: Record<WorldFact['modality'], ((actor: string, action: string, phase: string) => string)[]> = {
  required: [
    (actor, action, phase) => `During the ${phase}, ${actor} must ${action}.`,
    (actor, action, phase) => `For the ${phase} we require ${actor} to ${action}.`,
    (actor, action, phase) => `The requirement for the ${phase} is for ${actor} to ${action}.`,
  ],
  excluded: [
    (actor, action, phase) => `During the ${phase}, ${actor} must not ${action}.`,
    (actor, action, phase) => `For the ${phase}, do not let ${actor} ${action}.`,
    (actor, action, phase) => `We rule out letting ${actor} ${action} during the ${phase}.`,
  ],
  conditional: [
    (actor, action, phase) => `During the ${phase}, ${actor} must ${action} only if ${prerequisite}.`,
    (actor, action, phase) => `If ${prerequisite}, ${actor} must ${action} during the ${phase}.`,
    (actor, action, phase) => `For the ${phase}, let ${actor} ${action} on condition that ${prerequisite}.`,
  ],
  undecided: [
    (actor, action, phase) => `We haven’t decided whether ${actor} will ${action} during the ${phase}.`,
    (actor, action, phase) => `For the ${phase}, it is still unclear whether ${actor} will ${action}.`,
    (actor, action, phase) => `It is still open whether ${actor} will ${action} in the ${phase}.`,
  ],
};

function render(fact: WorldFact, surface: number) {
  const actor = fact.actor === 'staff' ? 'staff' : 'the system';
  return renderings[fact.modality][surface](actor, fact.action.text, fact.phase);
}

export function* scopedWorld() {
  for (const action of actions) {
    for (const actor of actors) {
      for (const phase of phases) {
        for (const modality of modalities) {
          const fact = { action, actor, phase, modality };
          const id = [action.field, actor, phase, modality].join('/');
          for (const [surface] of renderings[modality].entries()) {
            const quote = render(fact, surface);
            for (const controlFirst of [false, true]) {
              const source = (controlFirst ? [logoControl, quote] : [quote, logoControl]).join(' ');
              yield {
                id: `${id}/${surface}/${controlFirst ? 'control-first' : 'control-last'}`,
                meaningId: id,
                fact,
                quote,
                source,
                controlFirst,
                oppositeActor: actor === 'staff' ? 'system' : 'staff',
                oppositePhase: phase === 'pilot' ? 'wider launch' : 'pilot',
                prerequisite: modality === 'conditional' ? prerequisite : null,
              } as const;
            }
          }
        }
      }
    }
  }
}
