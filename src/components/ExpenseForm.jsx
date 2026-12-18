import { useEffect, useState } from 'react';
import { PlusCircle, Save, X, Check } from 'lucide-react';
import { CURRENCIES, formatMoney, fromCents, toCents } from '../utils/settlement';
import { useHisaab } from '../store/hisaabStore';

export function ExpenseForm({ group, editingExpense, onCancelEdit }) {
  const { dispatch } = useHisaab();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [splitBetween, setSplitBetween] = useState([]);
  const [error, setError] = useState('');

  // Reset form when editingExpense changes or active group changes
  useEffect(() => {
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmount(String(fromCents(editingExpense.amountCents)));
      setPaidBy(editingExpense.paidBy);
      setDate(editingExpense.date || new Date().toISOString().slice(0, 10));
      setSplitBetween(
        Array.isArray(editingExpense.splitBetween) && editingExpense.splitBetween.length > 0
          ? editingExpense.splitBetween
          : group.members.map((m) => m.id)
      );
      setError('');
    } else {
      setTitle('');
      setAmount('');
      setPaidBy(group.members[0]?.id || '');
      setDate(new Date().toISOString().slice(0, 10));
      setSplitBetween(group.members.map((m) => m.id));
      setError('');
    }
  }, [editingExpense, group.id]);

  // Keep paidBy and splitBetween valid when members are added or removed
  useEffect(() => {
    const memberIds = group.members.map((m) => m.id);
    const memberSet = new Set(memberIds);

    if (!memberSet.has(paidBy)) {
      setPaidBy(memberIds[0] || '');
    }

    if (!editingExpense) {
      setSplitBetween((prev) => {
        const validPrev = prev.filter((id) => memberSet.has(id));
        if (validPrev.length === 0) return memberIds;
        // Include newly added members if all previous members were selected
        const allPrevSelected = validPrev.length === prev.length;
        return allPrevSelected ? memberIds : validPrev;
      });
    }
  }, [group.members, paidBy, editingExpense]);

  function toggleParticipant(memberId) {
    setSplitBetween((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
    if (error) setError('');
  }

  function handleSelectAll() {
    setSplitBetween(group.members.map((m) => m.id));
    if (error) setError('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const amountCents = toCents(amount);

    if (group.members.length === 0) {
      setError('Add at least 1 person to the squad before logging an expense.');
      return;
    }
    if (!trimmedTitle) {
      setError('Enter a short description for this expense.');
      return;
    }
    if (amountCents <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (!paidBy) {
      setError('Select who paid for this expense.');
      return;
    }
    if (splitBetween.length === 0) {
      setError('Select at least one person to split this expense between.');
      return;
    }

    if (editingExpense) {
      dispatch({
        type: 'UPDATE_EXPENSE',
        id: editingExpense.id,
        title: trimmedTitle,
        amountCents,
        paidBy,
        splitBetween,
        date,
      });
      onCancelEdit();
    } else {
      dispatch({
        type: 'ADD_EXPENSE',
        title: trimmedTitle,
        amountCents,
        paidBy,
        splitBetween,
        date,
      });
      setTitle('');
      setAmount('');
      setSplitBetween(group.members.map((m) => m.id));
      setError('');
    }
  }

  const currencySymbol = (CURRENCIES[group.currency] || CURRENCIES.INR).symbol;
  const previewCents = toCents(amount);
  const perPersonCents =
    previewCents > 0 && splitBetween.length > 0
      ? Math.round(previewCents / splitBetween.length)
      : 0;

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-group">
          {editingExpense ? (
            <Save size={18} color="#4f46e5" />
          ) : (
            <PlusCircle size={18} color="#4f46e5" />
          )}
          <h2 className="card-title">
            {editingExpense ? 'Edit Expense' : 'Log an Expense'}
          </h2>
        </div>

        {editingExpense && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCancelEdit}
          >
            <X size={14} />
            Cancel
          </button>
        )}
      </div>

      <div className="card-body">
        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-full">
              <label className="field-label" htmlFor="expense-title">
                Description
              </label>
              <input
                id="expense-title"
                className="input"
                type="text"
                placeholder="e.g. Dinner at Fisherman's Wharf, Wi-Fi bill"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="expense-amount">
                Amount ({currencySymbol})
              </label>
              <input
                id="expense-amount"
                className="input mono"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="expense-payer">
                Paid By
              </label>
              <select
                id="expense-payer"
                className="select"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                disabled={group.members.length === 0}
              >
                {group.members.length === 0 ? (
                  <option value="">Add squad members first</option>
                ) : (
                  group.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="expense-date">
                Date
              </label>
              <input
                id="expense-date"
                className="input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <div
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  fontSize: '0.82rem',
                  color: '#475569',
                }}
              >
                Per person:{' '}
                <strong className="mono" style={{ color: '#0f172a' }}>
                  {formatMoney(perPersonCents, group.currency)}
                </strong>
              </div>
            </div>

            <div className="form-full">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                }}
              >
                <span className="field-label" style={{ marginBottom: 0 }}>
                  Split Equally Between ({splitBetween.length}/{group.members.length})
                </span>
                {group.members.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleSelectAll}
                  >
                    Select All
                  </button>
                )}
              </div>

              {group.members.length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Add squad members in the panel on the left to choose who shares the cost.
                </div>
              ) : (
                <div className="split-chips">
                  {group.members.map((member) => {
                    const selected = splitBetween.includes(member.id);
                    return (
                      <button
                        key={member.id}
                        type="button"
                        className={`split-chip ${selected ? 'selected' : ''}`}
                        onClick={() => toggleParticipant(member.id)}
                        aria-pressed={selected}
                      >
                        {selected && <Check size={13} />}
                        {member.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="form-full" style={{ marginTop: 4 }}>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={group.members.length === 0}
              >
                {editingExpense ? (
                  <>
                    <Save size={16} />
                    Save Changes
                  </>
                ) : (
                  <>
                    <PlusCircle size={16} />
                    Add Expense
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
