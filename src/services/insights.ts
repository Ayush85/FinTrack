import {Transaction} from '../types';
import {isDateInFilterRange, isOutflow} from '../utils';

/** Budget key: a category, or ALL_SPENDING for the month's total spending. */
export const ALL_SPENDING = 'All spending';
export const WARN_AT = 0.8;

export type BudgetStatus = 'ok' | 'warn' | 'over';

export interface BudgetProgress {
  key: string;
  limit: number;
  spent: number;
  ratio: number;
  status: BudgetStatus;
}

const statusOf = (ratio: number): BudgetStatus =>
  ratio >= 1 ? 'over' : ratio >= WARN_AT ? 'warn' : 'ok';

/** This month's spending against each budget, the total first. */
export const budgetProgress = (
  transactions: Transaction[],
  budgets: Record<string, number>,
  now: Date = new Date(),
): BudgetProgress[] => {
  const spent: Record<string, number> = {[ALL_SPENDING]: 0};
  for (const t of transactions) {
    if (isOutflow(t) && isDateInFilterRange(t.date, 'Month', now)) {
      spent[ALL_SPENDING] += t.amount;
      spent[t.category] = (spent[t.category] ?? 0) + t.amount;
    }
  }
  return Object.entries(budgets)
    .filter(([, limit]) => limit > 0)
    .map(([key, limit]) => {
      const s = Math.round((spent[key] ?? 0) * 100) / 100;
      const ratio = s / limit;
      return {key, limit, spent: s, ratio, status: statusOf(ratio)};
    })
    .sort((a, b) =>
      a.key === ALL_SPENDING
        ? -1
        : b.key === ALL_SPENDING
        ? 1
        : b.ratio - a.ratio,
    );
};

export interface AccountSummary {
  account: string;
  spent: number;
  received: number;
  count: number;
}

/** This month's money out and in per bank, wallet or cash, busiest first. */
export const accountSummaries = (
  transactions: Transaction[],
  now: Date = new Date(),
): AccountSummary[] => {
  const byAccount = new Map<string, AccountSummary>();
  for (const t of transactions) {
    if (!isDateInFilterRange(t.date, 'Month', now)) {
      continue;
    }
    const account = t.account ?? 'Unknown';
    const row = byAccount.get(account) ?? {
      account,
      spent: 0,
      received: 0,
      count: 0,
    };
    if (isOutflow(t)) {
      row.spent += t.amount;
    } else {
      row.received += t.amount;
    }
    row.count += 1;
    byAccount.set(account, row);
  }
  return [...byAccount.values()].sort(
    (a, b) => b.spent + b.received - (a.spent + a.received),
  );
};
