import {
  dayBars,
  dayLabel,
  groupByDay,
  inPeriod,
  monthWeeks,
  oldestDay,
  periodAt,
  periodFromRange,
  periodLabel,
  rangeLabel,
  stepPeriod,
  totalsOf,
} from '../src/services/period';
import {ALL_SPENDING, dailyAllowance} from '../src/services/insights';
import {typeFor} from '../src/components/form';
import {formatMoney, formatTotal, formatTyped, typeKey} from '../src/utils';
import {Transaction} from '../src/types';

const now = new Date(2026, 11, 24, 15, 0); // Thu 24 Dec 2026, 3 PM
const d = (day: number, month = 11, year = 2026) => new Date(year, month, day);
const t = (
  amount: number,
  date: Date,
  type: Transaction['type'] = 'Debit',
): Transaction => ({
  id: `${amount}-${date.getTime()}`,
  type,
  amount,
  category: 'Payment',
  message: '',
  address: 'NABIL',
  platform: 'Nabil',
  date,
});

describe('periods', () => {
  it('stops at today', () => {
    expect(periodAt('Month', now, now)).toEqual({
      unit: 'Month',
      from: d(1),
      to: d(24),
    });
    expect(periodAt('Month', d(9, 10), now).to).toEqual(d(30, 10));
    expect(periodAt('Week', now, now).from).toEqual(d(18));
    expect(periodAt('Day', d(30), now).to).toEqual(d(24));
  });

  it('steps back and forward, and stops at both ends', () => {
    const oldest = d(1, 9);
    const month = periodAt('Month', now, now);
    expect(stepPeriod(month, 1, oldest, now)).toBeNull();
    const november = stepPeriod(month, -1, oldest, now)!;
    expect(november).toEqual({unit: 'Month', from: d(1, 10), to: d(30, 10)});
    expect(stepPeriod(november, 1, oldest, now)).toEqual(month);
    const october = stepPeriod(november, -1, oldest, now)!;
    expect(stepPeriod(october, -1, oldest, now)).toBeNull();

    const week = periodAt('Week', now, now);
    const before = stepPeriod(week, -1, oldest, now)!;
    expect([before.from, before.to]).toEqual([d(11), d(17)]);
    expect(stepPeriod(before, 1, oldest, now)).toEqual(week);
    expect(stepPeriod(periodAt('Day', now, now), 1, oldest, now)).toBeNull();
  });

  it('steps a short February from a long month', () => {
    const march = periodAt('Month', d(31, 2), now);
    expect(stepPeriod(march, -1, d(1, 0), now)!.to).toEqual(d(28, 1));
  });

  it('turns picked dates into a plain day or month when they match', () => {
    expect(periodFromRange(d(5), d(5), now).unit).toBe('Day');
    expect(periodFromRange(d(1, 10), d(30, 10), now).unit).toBe('Month');
    expect(periodFromRange(d(1), d(24), now).unit).toBe('Month');
    expect(periodFromRange(d(14), d(20), now).unit).toBeNull();
  });

  it('names dates', () => {
    expect(dayLabel(d(24), now)).toBe('Today');
    expect(dayLabel(d(23), now)).toBe('Yesterday');
    expect(dayLabel(d(22), now)).toBe('Tue 22 Dec');
    expect(dayLabel(d(22, 11, 2025), now)).toBe('Mon 22 Dec 2025');
    expect(rangeLabel(d(14), d(20), now)).toBe('14 to 20 Dec');
    expect(rangeLabel(d(28, 10), d(4), now)).toBe('28 Nov to 4 Dec');
    expect(periodLabel(periodAt('Month', now, now), now)).toBe('December 2026');
  });
});

describe('days', () => {
  const list = [
    t(1860, new Date(2026, 11, 24, 10)),
    t(200, new Date(2026, 11, 24, 9), 'Recharge'),
    t(2500, new Date(2026, 11, 23, 18), 'Credit'),
    t(940, new Date(2026, 11, 23, 8)),
    t(780, new Date(2026, 10, 28, 8)),
  ];

  it('totals and groups by day', () => {
    expect(totalsOf(list)).toEqual({spent: 3780, received: 2500});
    expect(
      groupByDay(list).map(g => [
        g.date.getDate(),
        g.items.length,
        g.spent,
        g.received,
      ]),
    ).toEqual([
      [24, 2, 2060, 0],
      [23, 2, 940, 2500],
      [28, 1, 780, 0],
    ]);
    expect(inPeriod(list, periodAt('Day', now, now))).toHaveLength(2);
  });

  it('makes one bar a day and marks the future', () => {
    const bars = dayBars(list, d(24), now);
    expect(bars).toHaveLength(31);
    expect(bars[23]).toMatchObject({spent: 2060, received: 0, future: false});
    expect(bars[22]).toMatchObject({spent: 940, received: 2500});
    expect(bars[24].future).toBe(true);
    expect(dayBars(list, d(1, 1), now)).toHaveLength(28);
  });

  it('goes back to the oldest entry, or as far as SMS are read', () => {
    expect(oldestDay([], now)).toEqual(d(24 - 400));
    expect(oldestDay([t(1, d(1, 0, 2024))], now)).toEqual(d(1, 0, 2024));
  });

  it('lays out a month from Sunday', () => {
    const weeks = monthWeeks(d(1));
    expect(weeks).toHaveLength(5);
    expect(weeks[0].map(x => x?.getDate() ?? 0)).toEqual([0, 0, 1, 2, 3, 4, 5]);
    expect(weeks[4].map(x => x?.getDate() ?? 0)).toEqual([
      27, 28, 29, 30, 31, 0, 0,
    ]);
  });
});

describe('daily allowance', () => {
  const budget = (spent: number, limit: number) => ({
    key: ALL_SPENDING,
    spent,
    limit,
    ratio: spent / limit,
    status: 'ok' as const,
  });

  it('spreads what is left over the days left', () => {
    const a = dailyAllowance(budget(48310, 65000), now);
    expect([a.left, a.days, a.perDay, a.onPace]).toEqual([
      16690,
      7,
      2384,
      true,
    ]);
  });

  it('never goes below 0, and does not divide by 0 on the last day', () => {
    expect(dailyAllowance(budget(700, 500), now)).toMatchObject({
      left: -200,
      perDay: 0,
      onPace: false,
    });
    expect(dailyAllowance(budget(400, 500), d(31)).perDay).toBe(100);
  });
});

describe('amounts', () => {
  it('hides empty decimals', () => {
    expect(formatMoney(123456)).toBe('1,23,456');
    expect(formatMoney(99.5)).toBe('99.50');
    expect(formatTotal(1234.56)).toBe('1,235');
  });

  it('types on the number pad', () => {
    const type = (keys: string) =>
      keys.split(' ').reduce((text, k) => typeKey(text, k), '');
    expect(type('0 4 5 0')).toBe('450');
    expect(type('1 2 . 5 0 9')).toBe('12.50');
    expect(type('. 5')).toBe('0.5');
    expect(type('1 . .')).toBe('1.');
    expect(type('4 5 del')).toBe('4');
    expect(type('1 2 3 4 5 6 7 8 9 0')).toBe('123456789');
    expect(formatTyped('')).toBe('0');
    expect(formatTyped('123456.')).toBe('1,23,456.');
    expect(formatTyped('12.50')).toBe('12.50');
  });

  it('keeps recharges as their own type', () => {
    expect(typeFor('Expense', 'Mobile Recharge')).toBe('Recharge');
    expect(typeFor('Expense', 'Payment')).toBe('Debit');
    expect(typeFor('Income', 'Deposit')).toBe('Credit');
  });
});
