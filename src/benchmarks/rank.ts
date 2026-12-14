type BenchmarkRow = { metric: string; value: string };
type Outcome = 'gain' | 'unchanged' | 'observed';
type RankedRow = BenchmarkRow & { outcome: Outcome; gain: number };

const leftAndRight = /^(?:R2 )?(\d+\/\d+)(?: before| Round 2)? · (?:R3(?: v2)? )?(\d+\/\d+)(?: candidate)?$/u;
const measurement = /^(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+)|\s*(ms|s))?$/u;

function read(value: string) {
  const match = measurement.exec(value.trim());
  if (!match) return null;
  const magnitude = Number(match[1]);
  if (match[2]) {
    const total = Number(match[2]);
    return total > 0 && magnitude <= total ? { amount: magnitude / total, kind: 'fraction' } : null;
  }
  return { amount: match[3] === 's' ? magnitude * 1000 : magnitude, kind: match[3] ? 'time' : 'count' };
}

export function rankBenchmarkRows(rows: readonly BenchmarkRow[]) {
  const ranked = rows.flatMap<RankedRow>(row => {
    // A gain that lost paired requirements or fell short of its listed gate needs its full receipt.
    if (/\b(?:missed (?:release )?gate|paired obligation lost)\b/u.test(row.value) || row.metric === 'Release configuration') return [];
    const value = row.value.replace(/\s+\([^()]+\)$/u, '').replace(/ each$/u, '');
    const pair = /^(.*?)\s+→\s+(.*?)$/u.exec(value) ?? leftAndRight.exec(value);
    if (!pair) {
      if (value.includes('→') || /\b(?:R2|R3|Round 2|before)\b/u.test(value)) return [];
      const outcome: Outcome = / each$/u.test(row.value) ? 'unchanged' : 'observed';
      return [{ ...row, outcome, gain: 0 }];
    }
    const before = read(pair[1]);
    const after = read(pair[2]);
    if (!before || !after || before.kind !== after.kind) return [];
    const lowerIsBetter = / · lower\b/u.test(row.metric);
    const difference = (after.amount - before.amount) * (lowerIsBetter ? -1 : 1);
    if (difference < 0) return [];
    const gain = before.kind === 'fraction' ? difference :
      before.amount > 0 ? difference / before.amount : Number(difference > 0);
    const outcome: Outcome = gain > 0 ? 'gain' : 'unchanged';
    const shown = row.value.replace(/\s+\(needs work\)$/u, '');
    return [{ ...row, value: shown, outcome, gain }];
  });
  const order = { gain: 0, unchanged: 1, observed: 2 };
  return ranked.sort((left, right) => order[left.outcome] - order[right.outcome] || right.gain - left.gain);
}
