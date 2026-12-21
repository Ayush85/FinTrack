#!/usr/bin/env node
/* eslint-env node */
// Scores the current rule parser against a hand-labelled export.
// Usage: node scripts/score-rules.mjs path/to/labelled.csv
// Rows with an empty "label" column are skipped. See ml/README.md for the labels.
import {readFileSync} from 'node:fs';

const parseCsv = text => {
  const rows = [];
  let row = [];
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

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/score-rules.mjs labelled.csv');
  process.exit(2);
}

const [header, ...body] = parseCsv(readFileSync(file, 'utf8'));
const col = name => {
  const i = header.indexOf(name);
  if (i < 0) {
    console.error(`Missing column: ${name}`);
    process.exit(2);
  }
  return i;
};
const [iLabel, iType, iAmount, iRuleCat, iRuleType, iRuleAmount] = [
  'label',
  'type',
  'amount',
  'rule_category',
  'rule_type',
  'rule_amount',
].map(col);

const norm = v => (v ?? '').trim().toLowerCase();
const rows = body.filter(r => norm(r[iLabel]) !== '');
if (rows.length === 0) {
  console.error('No labelled rows yet: fill in the "label" column first.');
  process.exit(1);
}

const labels = [...new Set(rows.flatMap(r => [norm(r[iLabel]), norm(r[iRuleCat])]))].sort();
const stats = labels.map(label => {
  const tp = rows.filter(r => norm(r[iLabel]) === label && norm(r[iRuleCat]) === label).length;
  const fp = rows.filter(r => norm(r[iLabel]) !== label && norm(r[iRuleCat]) === label).length;
  const fn = rows.filter(r => norm(r[iLabel]) === label && norm(r[iRuleCat]) !== label).length;
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp + fn ? tp / (tp + fn) : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return {label, support: tp + fn, precision, recall, f1};
});

const pct = x => (x * 100).toFixed(1).padStart(6) + '%';
console.log(`Labelled rows: ${rows.length}\n`);
console.log('label'.padEnd(22) + 'support  precision  recall      F1');
for (const s of stats) {
  const cells = [pct(s.precision).padStart(11), pct(s.recall).padStart(9), pct(s.f1).padStart(8)];
  console.log(s.label.padEnd(22) + String(s.support).padStart(7) + cells.join(''));
}
const macroF1 = stats.reduce((a, s) => a + s.f1, 0) / stats.length;
const accuracy = rows.filter(r => norm(r[iLabel]) === norm(r[iRuleCat])).length / rows.length;

const txns = rows.filter(r => norm(r[iLabel]) !== 'not a transaction');
const typeOk = txns.filter(r => norm(r[iType]) === norm(r[iRuleType])).length;
const amounts = txns.filter(r => norm(r[iAmount]) !== '');
const amountOk = amounts.filter(
  r => Math.abs(Number(r[iAmount].replace(/,/g, '')) - Number(r[iRuleAmount] || NaN)) < 0.005,
).length;

console.log(`\nLabel accuracy: ${pct(accuracy).trim()}   macro-F1: ${pct(macroF1).trim()}`);
console.log(`Type (credit/debit/recharge) correct on transactions: ${typeOk}/${txns.length}`);
console.log(`Amount exact on rows with an amount filled in: ${amountOk}/${amounts.length}`);
