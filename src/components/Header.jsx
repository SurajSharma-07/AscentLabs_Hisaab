import { useState } from 'react';
import { Wallet, Plus, Pencil, Trash2, RotateCcw, Sparkles } from 'lucide-react';
import { CURRENCIES } from '../utils/settlement';
import { useHisaab } from '../store/hisaabStore';

export function Header() {
  const { state, activeGroup, dispatch } = useHisaab();
  const [modalMode, setModalMode] = useState(null); // 'create' | 'rename' | null
  const [groupName, setGroupName] = useState('');
  const [currency, setCurrency] = useState('INR');

  function openCreateModal() {
    setGroupName('');
    setCurrency(activeGroup?.currency || 'INR');
    setModalMode('create');
  }

  function openRenameModal() {
    setGroupName(activeGroup.name);
    setCurrency(activeGroup.currency || 'INR');
    setModalMode('rename');
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = groupName.trim();
    if (!trimmed) return;

    if (modalMode === 'create') {
      dispatch({ type: 'CREATE_GROUP', name: trimmed, currency });
    } else if (modalMode === 'rename') {
      dispatch({
        type: 'RENAME_GROUP',
        groupId: activeGroup.id,
        name: trimmed,
        currency,
      });
    }
    setModalMode(null);
  }

  function handleDeleteGroup() {
    const label =
      state.groups.length <= 1
        ? `Clear "${activeGroup.name}" and start fresh?`
        : `Delete group "${activeGroup.name}" and all its expenses?`;
    if (window.confirm(label)) {
      dispatch({ type: 'DELETE_GROUP', groupId: activeGroup.id });
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-row">
            <div className="brand">
              <div className="brand-icon" aria-hidden="true">
                <Wallet size={20} />
              </div>
              <div>
                <h1 className="brand-title">Hisaab</h1>
                <div className="brand-subtitle">
                  Split squad expenses · Settle in the fewest transactions
                </div>
              </div>
            </div>

            <div className="topbar-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => dispatch({ type: 'LOAD_DEMO' })}
                title="Load sample Goa Trip & Flat 302 groups"
              >
                <Sparkles size={14} />
                Sample Data
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  if (window.confirm('Clear all groups and start from a blank slate?')) {
                    dispatch({ type: 'RESET_EMPTY' });
                  }
                }}
                title="Reset to an empty group"
              >
                <RotateCcw size={14} />
                Start Fresh
              </button>
            </div>
          </div>

          <div className="topbar-row">
            <nav className="group-bar" aria-label="Expense groups">
              {state.groups.map((group) => {
                const isActive = group.id === activeGroup.id;
                const expenseCount = group.expenses.filter((e) => e.kind !== 'settlement').length;
                return (
                  <button
                    key={group.id}
                    type="button"
                    className={`group-pill ${isActive ? 'active' : ''}`}
                    onClick={() => dispatch({ type: 'SELECT_GROUP', groupId: group.id })}
                  >
                    <span>{group.name}</span>
                    <span className="group-pill-count">{expenseCount}</span>
                  </button>
                );
              })}
              <button
                type="button"
                className="group-pill group-pill-add"
                onClick={openCreateModal}
              >
                <Plus size={14} />
                New Group
              </button>
            </nav>

            <div className="group-controls">
              <select
                aria-label="Group currency"
                className="select select-compact"
                value={activeGroup.currency || 'INR'}
                onChange={(e) =>
                  dispatch({ type: 'SET_CURRENCY', currency: e.target.value })
                }
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={openRenameModal}
                title="Rename active group"
              >
                <Pencil size={13} />
                Rename
              </button>
              <button
                type="button"
                className="btn btn-danger-ghost"
                onClick={handleDeleteGroup}
                title="Delete active group"
                aria-label="Delete active group"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {modalMode && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>
              {modalMode === 'create' ? 'Create New Group' : 'Rename Group'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 12 }}>
                <label className="field-label" htmlFor="group-name-input">
                  Group Name
                </label>
                <input
                  id="group-name-input"
                  className="input"
                  type="text"
                  placeholder="e.g. Manali Trip, Hostel Room 4B"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div>
                <label className="field-label" htmlFor="group-currency-input">
                  Currency
                </label>
                <select
                  id="group-currency-input"
                  className="select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {Object.values(CURRENCIES).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalMode(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {modalMode === 'create' ? 'Create Group' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
