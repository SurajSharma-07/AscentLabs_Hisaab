import { useState } from 'react';
import { UserPlus, Trash2, Users } from 'lucide-react';
import { formatMoney } from '../utils/settlement';
import { useHisaab } from '../store/hisaabStore';

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function MembersPanel({ group, balances }) {
  const { dispatch } = useHisaab();
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState('');

  const balanceMap = new Map(balances.map((b) => [b.memberId, b]));

  function handleAddMember(e) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError('Enter a name first.');
      return;
    }
    const exists = group.members.some(
      (m) => m.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setError(`${trimmed} is already in ${group.name}.`);
      return;
    }

    dispatch({ type: 'ADD_MEMBER', name: trimmed });
    setNameInput('');
    setError('');
  }

  function memberHasExpenses(memberId) {
    return group.expenses.some(
      (exp) =>
        exp.paidBy === memberId ||
        (Array.isArray(exp.splitBetween) && exp.splitBetween.includes(memberId))
    );
  }

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-group">
          <Users size={18} color="#4f46e5" />
          <h2 className="card-title">Squad Members & Balances</h2>
        </div>
        <span className="badge badge-neutral">{group.members.length} people</span>
      </div>

      <div className="card-body">
        {error && <div className="error-banner">{error}</div>}

        <form className="inline-form" onSubmit={handleAddMember}>
          <input
            type="text"
            className="input"
            placeholder="Add person (e.g. Ananya)"
            aria-label="Member name"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (error) setError('');
            }}
          />
          <button type="submit" className="btn btn-primary">
            <UserPlus size={15} />
            Add
          </button>
        </form>

        {group.members.length === 0 ? (
          <div className="empty-state" style={{ marginTop: 14 }}>
            <div className="empty-state-icon">
              <Users size={18} />
            </div>
            <strong>No members in {group.name} yet</strong>
            <p>Add at least 2 people above to start logging and splitting expenses.</p>
          </div>
        ) : (
          <div className="member-list">
            {group.members.map((member) => {
              const info = balanceMap.get(member.id) || {
                paidCents: 0,
                shareCents: 0,
                netCents: 0,
              };
              const locked = memberHasExpenses(member.id);

              let badgeClass = 'badge-neutral';
              let statusLabel = 'Settled';
              if (info.netCents > 0) {
                badgeClass = 'badge-positive';
                statusLabel = `Gets ${formatMoney(info.netCents, group.currency)}`;
              } else if (info.netCents < 0) {
                badgeClass = 'badge-negative';
                statusLabel = `Owes ${formatMoney(Math.abs(info.netCents), group.currency)}`;
              }

              return (
                <div key={member.id} className="member-row">
                  <div className="member-info">
                    <div className="avatar">{getInitials(member.name)}</div>
                    <div style={{ minWidth: 0 }}>
                      <div className="member-name">{member.name}</div>
                      <div className="member-meta mono">
                        Paid {formatMoney(info.paidCents, group.currency)} · Share{' '}
                        {formatMoney(info.shareCents, group.currency)}
                      </div>
                    </div>
                  </div>

                  <div className="member-actions">
                    <span className={`badge ${badgeClass} mono`}>{statusLabel}</span>
                    <button
                      type="button"
                      className="btn btn-danger-ghost"
                      disabled={locked}
                      title={
                        locked
                          ? 'Remove or edit their expenses before deleting this member'
                          : `Remove ${member.name}`
                      }
                      aria-label={`Remove ${member.name}`}
                      onClick={() =>
                        dispatch({ type: 'REMOVE_MEMBER', memberId: member.id })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
