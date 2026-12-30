import {SMS_LOOKBACK_DAYS} from '../constants';
import {DateRange, Transaction, TypeFilter} from '../types';
import {isHomeCurrency, isInDateRange, isOutflow} from '../utils';

/** The dates Home shows, and the day bars, groups and labels made from them. */

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type Unit = 'Day' | 'Week' | 'Month';
export const UNITS: Unit[] = ['Day', 'Week', 'Month'];

export interface Period {
  /** Null for dates picked as a range. */
  unit: Unit | null;
  /** First and last day, both at midnight and both included. */
  from: Date;
  to: Date;
}

export const dayOf = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const isSameDay = (a: Date, b: Date) =>
  a.toDateString() === b.toDateString();
const earlier = (a: Date, b: Date) => (a < b ? a : b);
const lastOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
/** Whole days between two midnights, right across a clock change too. */
const daysBetween = (a: Date, b: Date) =>
  Math.round((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));

/** The day, week (7 days ending on `day`) or month around `day`, never past today. */
export const periodAt = (unit: Unit, day: Date, now = new Date()): Period => {
  const today = dayOf(now);
  const d = earlier(dayOf(day), today);
  if (unit === 'Day') {
    return {unit, from: d, to: d};
  }
  if (unit === 'Week') {
    return {unit, from: addDays(d, -6), to: d};
  }
  return {
    unit,
    from: new Date(d.getFullYear(), d.getMonth(), 1),
    to: earlier(lastOfMonth(d), today),
  };
};

/** Turns picked dates into a period, using the plain Day or Month when they match one. */
export const periodFromRange = (
  from: Date,
  to: Date,
  now = new Date(),
): Period => {
  const a = dayOf(from);
  const b = dayOf(to);
  if (isSameDay(a, b)) {
    return periodAt('Day', a, now);
  }
  const month = periodAt('Month', b, now);
  if (isSameDay(month.from, a) && isSameDay(month.to, b)) {
    return month;
  }
  return {unit: null, from: a, to: b};
};

/** Oldest day with anything to show: the first entry, or as far back as SMS are read. */
export const oldestDay = (transactions: Transaction[], now = new Date()) => {
  const limit = addDays(now, -SMS_LOOKBACK_DAYS);
  return transactions.reduce((min, t) => earlier(min, dayOf(t.date)), limit);
};

/** The period before (-1) or after (1). Null when that would leave the days we have. */
export const stepPeriod = (
  p: Period,
  direction: -1 | 1,
  oldest: Date,
  now = new Date(),
): Period | null => {
  const today = dayOf(now);
  let next: Period;
  if (p.unit === 'Month') {
    next = periodAt(
      'Month',
      new Date(p.from.getFullYear(), p.from.getMonth() + direction, 1),
      now,
    );
    if (direction === 1 && isSameDay(next.from, p.from)) {
      return null;
    }
  } else {
    const length = daysBetween(p.from, p.to) + 1;
    const to = earlier(addDays(p.to, direction * length), today);
    if (direction === 1 && isSameDay(to, p.to)) {
      return null;
    }
    next = {unit: p.unit, from: addDays(to, 1 - length), to};
  }
  return next.to < oldest ? null : next;
};

const shortMonth = (d: Date) => MONTH_NAMES[d.getMonth()].slice(0, 3);

/** "14 Dec", with the year when it is not this year. */
export const shortDate = (d: Date, now = new Date()) =>
  `${d.getDate()} ${shortMonth(d)}${
    d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`
  }`;

/** "Today", "Yesterday" or "Tue 22 Dec". */
export const dayLabel = (d: Date, now = new Date()) =>
  isSameDay(d, now)
    ? 'Today'
    : isSameDay(d, addDays(now, -1))
    ? 'Yesterday'
    : `${WEEKDAYS[d.getDay()]} ${shortDate(d, now)}`;

/** "14 to 20 Dec" or "28 Nov to 4 Dec". */
export const rangeLabel = (from: Date, to: Date, now = new Date()) => {
  if (isSameDay(from, to)) {
    return shortDate(from, now);
  }
  const sameMonth =
    from.getMonth() === to.getMonth() &&
    from.getFullYear() === to.getFullYear();
  return `${sameMonth ? from.getDate() : shortDate(from, now)} to ${shortDate(
    to,
    now,
  )}`;
};

export const monthLabel = (d: Date) =>
  `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;

export const periodLabel = (p: Period, now = new Date()) =>
  p.unit === 'Month'
    ? monthLabel(p.from)
    : p.unit === 'Day'
    ? dayLabel(p.from, now)
    : rangeLabel(p.from, p.to, now);

export interface Totals {
  spent: number;
  received: number;
}

/** In Nepali rupees. Other currencies are left out. */
export const totalsOf = (transactions: Transaction[]): Totals => {
  const totals = {spent: 0, received: 0};
  for (const t of transactions.filter(isHomeCurrency)) {
    totals[isOutflow(t) ? 'spent' : 'received'] += t.amount;
  }
  return totals;
};

export const inPeriod = (transactions: Transaction[], range: DateRange) =>
  transactions.filter(t => isInDateRange(t.date, range));

export interface DayBar extends Totals {
  date: Date;
  future: boolean;
}

/** One bar for each day of the month that `day` is in. */
export const dayBars = (
  transactions: Transaction[],
  day: Date,
  now = new Date(),
): DayBar[] => {
  const today = dayOf(now);
  const year = day.getFullYear();
  const month = day.getMonth();
  const bars: DayBar[] = Array.from(
    {length: lastOfMonth(day).getDate()},
    (_, i) => {
      const date = new Date(year, month, i + 1);
      return {date, future: date > today, spent: 0, received: 0};
    },
  );
  for (const t of transactions.filter(isHomeCurrency)) {
    if (t.date.getFullYear() === year && t.date.getMonth() === month) {
      bars[t.date.getDate() - 1][isOutflow(t) ? 'spent' : 'received'] +=
        t.amount;
    }
  }
  return bars;
};

export interface DayGroup extends Totals {
  key: string;
  date: Date;
  items: Transaction[];
  /** How many of the items are in Nepali rupees, so in the totals. */
  counted: number;
}

/** Splits a list that is sorted newest first into days, each with its totals. */
export const groupByDay = (transactions: Transaction[]): DayGroup[] => {
  const groups: DayGroup[] = [];
  for (const t of transactions) {
    const key = t.date.toDateString();
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = {
        key,
        date: dayOf(t.date),
        items: [],
        counted: 0,
        spent: 0,
        received: 0,
      };
      groups.push(group);
    }
    group.items.push(t);
    if (isHomeCurrency(t)) {
      group.counted += 1;
      group[isOutflow(t) ? 'spent' : 'received'] += t.amount;
    }
  }
  return groups;
};

export const ofType = (transactions: Transaction[], type: TypeFilter) =>
  type === 'All'
    ? transactions
    : transactions.filter(t => isOutflow(t) === (type === 'Debit'));

/** Weeks of a month, Sunday first, with null for days outside it. */
export const monthWeeks = (month: Date): Array<Array<Date | null>> => {
  const year = month.getFullYear();
  const m = month.getMonth();
  const blanks = new Date(year, m, 1).getDay();
  const days = lastOfMonth(month).getDate();
  const weeks: Array<Array<Date | null>> = [];
  for (let start = 1 - blanks; start <= days; start += 7) {
    weeks.push(
      Array.from({length: 7}, (_, i) => {
        const day = start + i;
        return day < 1 || day > days ? null : new Date(year, m, day);
      }),
    );
  }
  return weeks;
};
