import { differenceInCalendarMonths, parseISO } from 'date-fns';
import type { Goal, GoalMove, ISODate, Satang } from './types';

export function goalProgress(goal: Goal, moves: GoalMove[], today: ISODate) {
  const saved: Satang = moves.reduce((a, m) => (m.deletedAt === null && m.goalId === goal.id ? a + m.amount : a), 0);
  const remaining = Math.max(0, goal.target - saved);
  const percent = Math.max(0, Math.min(100, Math.floor((saved * 100) / goal.target)));
  const state: 'open' | 'late' | 'complete' = remaining === 0 ? 'complete' : goal.targetDate !== null && goal.targetDate < today ? 'late' : 'open';
  const perMonth =
    state === 'open' && goal.targetDate !== null
      ? Math.ceil(remaining / Math.max(1, differenceInCalendarMonths(parseISO(goal.targetDate), parseISO(today))))
      : null;
  return { saved, remaining, percent, state, perMonth };
}
