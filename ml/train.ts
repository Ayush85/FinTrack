/// <reference types="node" />
/* eslint-disable no-bitwise -- deterministic random numbers */
/**
 * Trains the small SMS classifier and writes src/services/classifier/model.json.
 *
 *   node --experimental-strip-types --import ./ml/register.mjs ml/train.ts                 # made-up SMS only
 *   node --experimental-strip-types --import ./ml/register.mjs ml/train.ts ml/data/labelled.csv
 *
 * The CSV is a labelling export (columns body, label) with real SMS. It stays on your
 * computer: ml/data/ is ignored by git. Without it the model learns only from the made-up
 * SMS in ml/synthetic, and its scores say nothing about real accuracy.
 */
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {MADE_UP_SMS} from './synthetic/madeUpSms';
import {FEATURE_DIM, featurize} from '../src/services/classifier/features';
import {encodeBase64, loadModel, predict} from '../src/services/classifier/model';
import type {ModelFile} from '../src/services/classifier/model';

export const LABELS = [
  'Wallet Load',
  'Fund Transfer',
  'Withdrawal',
  'Deposit',
  'Mobile Recharge',
  'Payment',
  'Not a transaction',
];

interface Example {
  text: string;
  label: number;
  /** Examples from one source message share a group, so they never split across folds. */
  group: string;
}

// Deterministic random numbers, so a run can be repeated.
let seed = 42;
const rand = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};
const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

const SHOPS = ['BHATBHATENI', 'BIG MART', 'SALESBERRY', 'KK MART', 'DARAZ', 'FOODMANDU', 'PATHAO', 'CHHAYA CENTER', 'HIMALAYAN JAVA', 'NEPAL OIL'];
const PEOPLE = ['RAM SHARMA', 'SITA KC', 'HARI THAPA', 'GITA RAI', 'BIKASH GURUNG', 'ANITA MAGAR'];
const TAILS = ['', ' Avl Bal NPR 12,345.67', ' Thank you.', ' -NABIL', ' Call 16600'];

/** Variants of a made-up SMS: other shop and person names, extra tail, other casing. */
const variants = (body: string, n: number): string[] => {
  const out = [body];
  for (let i = 1; i < n; i++) {
    let t = body
      .replace(/\b(at|to)\s+([A-Z][A-Z.&' ]{2,}[A-Z])/g, (_m, w) => `${w} ${pick(SHOPS)}`)
      .replace(/\b(from|by)\s+([A-Z]{2,} [A-Z]{2,})\b/g, (_m, w) => `${w} ${pick(PEOPLE)}`);
    if (rand() < 0.3) {
      t = t.replace(/^Dear Customer,?\s*/i, '');
    }
    t += pick(TAILS);
    if (rand() < 0.2) {
      t = t.toUpperCase();
    }
    out.push(t);
  }
  return out;
};

const parseCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        cell += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += c;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter(r => r.some(v => v.trim() !== ''));
};

const loadExamples = (csvPath?: string): {examples: Example[]; real: number} => {
  const examples: Example[] = [];
  MADE_UP_SMS.forEach((s, i) => {
    const label = LABELS.indexOf(s.label);
    for (const text of variants(s.body, 40)) {
      examples.push({text, label, group: `made-up-${i}`});
    }
  });
  let real = 0;
  if (csvPath && existsSync(csvPath)) {
    const [header, ...rows] = parseCsv(readFileSync(csvPath, 'utf8'));
    const iBody = header.indexOf('body');
    const iLabel = header.indexOf('label');
    rows.forEach((r, i) => {
      const label = LABELS.findIndex(l => l.toLowerCase() === (r[iLabel] ?? '').trim().toLowerCase());
      if (label >= 0 && r[iBody]) {
        examples.push({text: r[iBody], label, group: `real-${i}`});
        real++;
      }
    });
  }
  return {examples, real};
};

/** Softmax regression trained with SGD and L2. Weights are labels x dim. */
const train = (examples: Example[], epochs = 25): {w: Float32Array; b: Float32Array} => {
  const C = LABELS.length;
  const w = new Float32Array(C * FEATURE_DIM);
  const b = new Float32Array(C);
  const xs = examples.map(e => featurize(e.text));
  const order = examples.map((_, i) => i);
  for (let epoch = 0; epoch < epochs; epoch++) {
    const lr = 0.5 / (1 + epoch * 0.2);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const i of order) {
      const x = xs[i];
      const z = new Float32Array(C);
      for (let c = 0; c < C; c++) {
        let s = b[c];
        x.forEach((v, k) => (s += w[c * FEATURE_DIM + k] * v));
        z[c] = s;
      }
      const max = Math.max(...z);
      let sum = 0;
      for (let c = 0; c < C; c++) {
        z[c] = Math.exp(z[c] - max);
        sum += z[c];
      }
      for (let c = 0; c < C; c++) {
        const g = z[c] / sum - (c === examples[i].label ? 1 : 0);
        b[c] -= lr * g;
        x.forEach((v, k) => {
          const idx = c * FEATURE_DIM + k;
          w[idx] -= lr * (g * v + 1e-4 * w[idx]);
        });
      }
    }
  }
  return {w, b};
};

const toModelFile = (w: Float32Array, b: Float32Array, trainedOn: string): ModelFile => {
  let max = 0;
  w.forEach(v => (max = Math.max(max, Math.abs(v))));
  const scale = max / 127 || 1;
  const q = new Int8Array(w.length);
  w.forEach((v, i) => (q[i] = Math.max(-127, Math.min(127, Math.round(v / scale)))));
  return {
    version: 1,
    trainedOn,
    labels: LABELS,
    dim: FEATURE_DIM,
    weights: encodeBase64(new Uint8Array(q.buffer)),
    scale,
    bias: Array.from(b, v => Math.round(v * 1e4) / 1e4),
  };
};

/** Accuracy on whole source messages the model never saw, 5 folds. */
const crossValidate = (examples: Example[], trainedOn: string): number => {
  const groups = [...new Set(examples.map(e => e.group))];
  let right = 0;
  let total = 0;
  for (let f = 0; f < 5; f++) {
    const held = new Set(groups.filter((_, i) => i % 5 === f));
    const {w, b} = train(examples.filter(e => !held.has(e.group)), 15);
    const model = loadModel(toModelFile(w, b, trainedOn));
    for (const e of examples.filter(x => held.has(x.group))) {
      total++;
      if (predict(model, e.text).label === LABELS[e.label]) {
        right++;
      }
    }
  }
  return right / total;
};

const csvPath = process.argv[2];
const {examples, real} = loadExamples(csvPath);
const trainedOn = real > 0 ? `labelled-real (${real}) + made-up` : 'made-up';
const cv = crossValidate(examples, trainedOn);
const {w, b} = train(examples);
const file = toModelFile(w, b, trainedOn);
writeFileSync('src/services/classifier/model.json', JSON.stringify(file) + '\n');

console.log(`Examples: ${examples.length} (${real} real, ${examples.length - real} made-up)`);
console.log(`Accuracy on unseen source messages (5-fold): ${(cv * 100).toFixed(1)}%`);
if (real === 0) {
  console.log('Trained on made-up SMS only: this number is NOT real accuracy.');
}
console.log(`Model: ${(JSON.stringify(file).length / 1024).toFixed(0)} KB`);
