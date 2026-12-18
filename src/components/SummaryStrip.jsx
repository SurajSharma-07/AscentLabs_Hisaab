import { Receipt, Users, ArrowLeftRight, CircleDollarSign } from 'lucide-react';
import { formatMoney } from '../utils/settlement';

export function SummaryStrip({ group, totalSpentCents, transferCount }) {
  const expenseCount = group.expenses.filter((e) => e.kind !== 'settlement').length;
  const memberCount = group.members.length;
  const maxPossible = Math.max(0, memberCount - 1);

  return (
    <section className="summary-grid" aria-label="Group overview">
      <div className="stat-card">
        <div className="stat-label">
          <CircleDollarSign size={14} />
          Total Group Spend
        </div>
        <div className="stat-value mono">
          {formatMoney(totalSpentCents, group.currency)}
        </div>
        <div className="stat-sub">Across {group.name}</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">
          <Users size={14} />
          Squad Members
        </div>
        <div className="stat-value mono">{memberCount}</div>
        <div className="stat-sub">
          {memberCount === 0 ? 'Add people below' : 'Active participants'}
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-label">
          <Receipt size={14} />
          Expenses Logged
        </div>
        <div className="stat-value mono">{expenseCount}</div>
        <div className="stat-sub">Saved automatically</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">
          <ArrowLeftRight size={14} />
          Transfers Needed
        </div>
        <div className="stat-value mono">{transferCount}</div>
        <div className="stat-sub">
          {transferCount === 0
            ? memberCount > 0 && expenseCount > 0
              ? 'All settled up!'
              : 'No pending debts'
            : `Optimal (at most ${maxPossible})`}
        </div>
      </div>
    </section>
  );
}
