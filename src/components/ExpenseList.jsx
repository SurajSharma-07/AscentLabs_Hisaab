import { useState } from 'react';
import { Receipt, Pencil, Trash2, Search } from 'lucide-react';
import { formatMoney } from '../utils/settlement';
import { useHisaab } from '../store/hisaabStore';

export function ExpenseList({ group, editingId, onEditExpense }) {
  const { dispatch } = useHisaab();
  const [filter, setFilter] = useState('all'); // 'all' | 'expense' | 'settlement'
  const [query, setQuery] = useState('');

  const memberMap = new Map(group.members.map((m) => [m.id, m.name]));

  const filteredExpenses = group.expenses.filter((exp) => {
    if (filter === 'expense' && exp.kind === 'settlement') return false;
    if (filter === 'settlement' && exp.kind !== 'settlement') return false;

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const payerName = (memberMap.get(exp.paidBy) || '').toLowerCase();
      return exp.title.toLowerCase().includes(q) || payerName.includes(q);
    }
    return true;
  });

  function formatParticipants(splitBetween) {
    if (!Array.isArray(splitBetween) || splitBetween.length === 0) {
      return 'everyone';
    }
    if (splitBetween.length === group.members.length && group.members.length > 1) {
      return `all ${splitBetween.length}`;
    }
    const names = splitBetween.map((id) => memberMap.get(id) || 'Unknown');
    if (names.length <= 3) return names.join(', ');
    return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
  }

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-group">
          <Receipt size={18} color="#4f46e5" />
          <h2 className="card-title">Expense Ledger</h2>
        </div>
        <span className="badge badge-neutral">
          {group.expenses.length} {group.expenses.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="card-body">
        {group.expenses.length > 0 && (
          <div className="expense-toolbar">
            <div className="filter-tabs" role="tablist" aria-label="Filter entries">
              {[
                { key: 'all', label: 'All' },
                { key: 'expense', label: 'Expenses' },
                { key: 'settlement', label: 'Settlements' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.key}
                  className={`filter-tab ${filter === tab.key ? 'active' : ''}`}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', flex: '1 1 180px', maxWidth: 260 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                className="input"
                style={{ paddingLeft: 30, paddingTop: 6, paddingBottom: 6, fontSize: '0.84rem' }}
                placeholder="Search title or payer..."
                aria-label="Search expenses"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        )}

        {filteredExpenses.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Receipt size={18} />
            </div>
            <strong>
              {group.expenses.length === 0
                ? 'No expenses logged yet'
                : 'No matching entries found'}
            </strong>
            <p>
              {group.expenses.length === 0
                ? 'Use the form above to record your first group expense.'
                : 'Try clearing your search or switching the filter tab.'}
            </p>
          </div>
        ) : (
          <div className="expense-list">
            {filteredExpenses.map((expense) => {
              const payerName = memberMap.get(expense.paidBy) || 'Unknown';
              const isSettlement = expense.kind === 'settlement';
              const isEditing = editingId === expense.id;

              return (
                <article
                  key={expense.id}
                  className={`expense-row ${isSettlement ? 'settlement' : ''} ${
                    isEditing ? 'editing' : ''
                  }`}
                >
                  <div className="expense-main">
                    <div className="expense-title">
                      {expense.title}
                      {isSettlement && (
                        <span
                          className="badge badge-positive"
                          style={{ marginLeft: 8, verticalAlign: 'middle' }}
                        >
                          Settlement
                        </span>
                      )}
                    </div>
                    <div className="expense-sub">
                      <span>
                        Paid by <strong>{payerName}</strong>
                      </span>
                      <span>·</span>
                      <span>
                        {isSettlement
                          ? `To ${formatParticipants(expense.splitBetween)}`
                          : `Split among ${formatParticipants(expense.splitBetween)}`}
                      </span>
                      {expense.date && (
                        <>
                          <span>·</span>
                          <span>{expense.date}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="expense-right">
                    <span className="expense-amount mono">
                      {formatMoney(expense.amountCents, group.currency)}
                    </span>
                    <div className="expense-actions">
                      {!isSettlement && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => onEditExpense(expense)}
                          title="Edit expense"
                          aria-label={`Edit ${expense.title}`}
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger-ghost"
                        onClick={() => {
                          if (isEditing) onEditExpense(null);
                          dispatch({ type: 'DELETE_EXPENSE', id: expense.id });
                        }}
                        title="Delete entry"
                        aria-label={`Delete ${expense.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
