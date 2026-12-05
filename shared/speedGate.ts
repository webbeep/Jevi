/**
 * Compare two builds measured in the same run.
 * A miss is a candidate median more than 50 ms slower and outside the
 * baseline's own pass-to-pass spread. A gap inside that spread is noise.
 */

export function median(samples: readonly number[]): number | null {
  const sorted = samples.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? null;
  const left = sorted[mid - 1];
  const right = sorted[mid];
  if (left == null || right == null) return null;
  return (left + right) / 2;
}

export interface SpeedGate {
  baselineMedians: number[];
  candidateMedians: number[];
  baselineMedian: number;
  candidateMedian: number;
  spread: number;
  delta: number;
  fail: boolean;
}

export function speedGate(
  baselinePasses: readonly (readonly number[])[],
  candidatePasses: readonly (readonly number[])[],
): SpeedGate {
  const baselineMedians = baselinePasses.flatMap((pass) => {
    const value = median(pass);
    return value == null ? [] : [value];
  });
  const candidateMedians = candidatePasses.flatMap((pass) => {
    const value = median(pass);
    return value == null ? [] : [value];
  });
  const baselineMedian = median(baselineMedians);
  const candidateMedian = median(candidateMedians);
  if (baselineMedian == null || candidateMedian == null || baselineMedians.length < 2) {
    return {
      baselineMedians,
      candidateMedians,
      baselineMedian: baselineMedian ?? Number.NaN,
      candidateMedian: candidateMedian ?? Number.NaN,
      spread: Number.NaN,
      delta: Number.NaN,
      fail: true,
    };
  }
  const spread = Math.max(...baselineMedians) - Math.min(...baselineMedians);
  const delta = candidateMedian - baselineMedian;
  return {
    baselineMedians,
    candidateMedians,
    baselineMedian,
    candidateMedian,
    spread,
    delta,
    fail: delta > 50 && delta > spread,
  };
}
