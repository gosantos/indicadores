// Pure functions over plain number arrays. No database access here.

export function sum(xs: readonly number[]): number {
  let s = 0;
  for (const x of xs) s += x;
  return s;
}

export function mean(xs: readonly number[]): number {
  return xs.length === 0 ? NaN : sum(xs) / xs.length;
}

export function sorted(xs: readonly number[]): number[] {
  return [...xs].sort((a, b) => a - b);
}

/** Quantile with linear interpolation (type 7, the default in R and NumPy). Expects sorted input. */
export function quantile(sortedXs: readonly number[], p: number): number {
  const n = sortedXs.length;
  if (n === 0) return NaN;
  const h = (n - 1) * p;
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  return sortedXs[lo] + (h - lo) * (sortedXs[hi] - sortedXs[lo]);
}

/** Sample variance (n - 1). */
export function variance(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 2) return NaN;
  const m = mean(xs);
  let ss = 0;
  for (const x of xs) ss += (x - m) ** 2;
  return ss / (n - 1);
}

export function stdev(xs: readonly number[]): number {
  return Math.sqrt(variance(xs));
}

export function modes(xs: readonly number[]): number[] {
  const counts = new Map<number, number>();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  let best = 0;
  for (const c of counts.values()) best = Math.max(best, c);
  if (best < 2) return [];
  return [...counts].filter(([, c]) => c === best).map(([x]) => x).sort((a, b) => a - b);
}

/** Adjusted Fisher-Pearson sample skewness. */
export function skewness(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 3) return NaN;
  const m = mean(xs);
  const s = stdev(xs);
  if (s === 0) return 0;
  let acc = 0;
  for (const x of xs) acc += ((x - m) / s) ** 3;
  return (n / ((n - 1) * (n - 2))) * acc;
}

/** Sample excess kurtosis (0 for a normal distribution). */
export function kurtosis(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 4) return NaN;
  const m = mean(xs);
  const s = stdev(xs);
  if (s === 0) return 0;
  let acc = 0;
  for (const x of xs) acc += ((x - m) / s) ** 4;
  return (
    ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * acc -
    (3 * (n - 1) ** 2) / ((n - 2) * (n - 3))
  );
}

export type Describe = {
  n: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  variance: number;
  stdev: number;
  cv: number;
  sem: number;
  q1: number;
  q3: number;
  iqr: number;
  skewness: number;
  kurtosis: number;
  ci95: [number, number];
  outliers: number[];
};

export function describe(xs: readonly number[]): Describe {
  const s = sorted(xs);
  const n = s.length;
  const m = mean(s);
  const sd = stdev(s);
  const q1 = quantile(s, 0.25);
  const q3 = quantile(s, 0.75);
  const iqr = q3 - q1;
  const sem = sd / Math.sqrt(n);
  const t = tCritical95(n - 1);
  return {
    n,
    sum: sum(s),
    mean: m,
    median: quantile(s, 0.5),
    modes: modes(s),
    min: s[0] ?? NaN,
    max: s[n - 1] ?? NaN,
    range: n ? s[n - 1] - s[0] : NaN,
    variance: variance(s),
    stdev: sd,
    cv: m !== 0 ? sd / Math.abs(m) : NaN,
    sem,
    q1,
    q3,
    iqr,
    skewness: skewness(s),
    kurtosis: kurtosis(s),
    ci95: [m - t * sem, m + t * sem],
    outliers: s.filter((x) => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr),
  };
}

export type Bin = { from: number; to: number; count: number };

/** Histogram with Sturges' rule for the number of bins. */
export function histogram(xs: readonly number[], bins?: number): Bin[] {
  const n = xs.length;
  if (n === 0) return [];
  const s = sorted(xs);
  const lo = s[0];
  const hi = s[n - 1];
  const k = bins ?? Math.max(1, Math.ceil(Math.log2(n) + 1));
  if (lo === hi) return [{ from: lo, to: hi, count: n }];
  const width = (hi - lo) / k;
  const out: Bin[] = Array.from({ length: k }, (_, i) => ({
    from: lo + i * width,
    to: lo + (i + 1) * width,
    count: 0,
  }));
  for (const x of s) out[Math.min(k - 1, Math.floor((x - lo) / width))].count++;
  return out;
}

export function pearson(xs: readonly number[], ys: readonly number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return NaN;
  const mx = mean(xs.slice(0, n));
  const my = mean(ys.slice(0, n));
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  return sxy / Math.sqrt(sxx * syy);
}

/** Least squares fit y = intercept + slope * x over the first min(n) pairs. */
export function linearRegression(xs: readonly number[], ys: readonly number[]) {
  const n = Math.min(xs.length, ys.length);
  const x = xs.slice(0, n);
  const y = ys.slice(0, n);
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
  }
  const slope = sxy / sxx;
  const r = pearson(x, y);
  return { n, slope, intercept: my - slope * mx, r2: r * r };
}

/** Welch's t-test for two independent samples. */
export function welch(a: readonly number[], b: readonly number[]) {
  const va = variance(a) / a.length;
  const vb = variance(b) / b.length;
  const t = (mean(a) - mean(b)) / Math.sqrt(va + vb);
  const df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  return { t, df, p: 2 * (1 - studentTCdf(Math.abs(t), df)) };
}

/** Cohen's d with pooled standard deviation. */
export function cohensD(a: readonly number[], b: readonly number[]): number {
  const na = a.length;
  const nb = b.length;
  const pooled = Math.sqrt(((na - 1) * variance(a) + (nb - 1) * variance(b)) / (na + nb - 2));
  return (mean(a) - mean(b)) / pooled;
}

// ---- Student's t distribution ---------------------------------------------

function logGamma(z: number): number {
  // Lanczos approximation, g = 7.
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) x += c[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Regularized incomplete beta function, by continued fraction. */
function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x >= (a + 1) / (a + b + 2)) return 1 - incompleteBeta(1 - x, b, a);
  let f = 1, c = 1, d = 0;
  for (let i = 0; i <= 200; i++) {
    const m = i >> 1;
    const num =
      i === 0 ? 1
      : i % 2 === 0 ? (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m))
      : -((a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 + num * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    d = 1 / d;
    c = 1 + num / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    const cd = c * d;
    f *= cd;
    if (Math.abs(1 - cd) < 1e-12) break;
  }
  return (bt * (f - 1)) / a;
}

export function studentTCdf(t: number, df: number): number {
  const x = df / (df + t * t);
  const tail = 0.5 * incompleteBeta(x, df / 2, 0.5);
  return t >= 0 ? 1 - tail : tail;
}

/** Two-sided 95% critical value, by bisection on the CDF. */
export function tCritical95(df: number): number {
  if (!(df >= 1)) return NaN;
  let lo = 0, hi = 100;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (studentTCdf(mid, df) < 0.975) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Parses numbers separated by commas, semicolons, whitespace or new lines. Accepts "1,5" only when separated by ";" or lines. */
export function parseNumbers(text: string): { values: number[]; rejected: string[] } {
  const usesSemicolonsOrLines = /[;\n]/.test(text) && !/\d,\d+,\d/.test(text);
  const tokens = text
    .split(usesSemicolonsOrLines ? /[;\n\t]+/ : /[,;\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const values: number[] = [];
  const rejected: string[] = [];
  for (const token of tokens) {
    const normalized = usesSemicolonsOrLines ? token.replace(/\s/g, "").replace(",", ".") : token;
    const x = Number(normalized);
    if (normalized !== "" && Number.isFinite(x)) values.push(x);
    else rejected.push(token);
  }
  return { values, rejected };
}
