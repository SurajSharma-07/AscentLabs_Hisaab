import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  createEmptyState,
  hisaabReducer,
  loadState,
  saveState,
} from './hisaabStore.jsx';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
}

describe('hisaabStore reducer & persistence', () => {
  it('creates groups, adds members, and logs/edits/deletes expenses', () => {
    let state = createEmptyState();
    state = hisaabReducer(state, { type: 'CREATE_GROUP', name: 'Manali Trip', currency: 'INR' });
    expect(state.groups).toHaveLength(2);

    state = hisaabReducer(state, { type: 'ADD_MEMBER', name: 'Riya' });
    state = hisaabReducer(state, { type: 'ADD_MEMBER', name: 'Dev' });
    const active = state.groups.find((g) => g.id === state.activeGroupId);
    expect(active.members).toHaveLength(2);

    const [riya, dev] = active.members;
    state = hisaabReducer(state, {
      type: 'ADD_EXPENSE',
      title: 'Bus Tickets',
      amountCents: 120000,
      paidBy: riya.id,
      splitBetween: [riya.id, dev.id],
      date: '2026-12-17',
    });

    let updatedGroup = state.groups.find((g) => g.id === state.activeGroupId);
    expect(updatedGroup.expenses).toHaveLength(1);
    const expenseId = updatedGroup.expenses[0].id;

    // Removing member referenced in expense should be blocked
    state = hisaabReducer(state, { type: 'REMOVE_MEMBER', memberId: dev.id });
    updatedGroup = state.groups.find((g) => g.id === state.activeGroupId);
    expect(updatedGroup.members).toHaveLength(2);

    // Edit expense
    state = hisaabReducer(state, {
      type: 'UPDATE_EXPENSE',
      id: expenseId,
      title: 'Volvo Bus Tickets',
      amountCents: 140000,
      paidBy: riya.id,
      splitBetween: [riya.id, dev.id],
      date: '2026-12-17',
    });
    updatedGroup = state.groups.find((g) => g.id === state.activeGroupId);
    expect(updatedGroup.expenses[0].title).toBe('Volvo Bus Tickets');
    expect(updatedGroup.expenses[0].amountCents).toBe(140000);

    // Delete expense, then member can be removed
    state = hisaabReducer(state, { type: 'DELETE_EXPENSE', id: expenseId });
    state = hisaabReducer(state, { type: 'REMOVE_MEMBER', memberId: dev.id });
    updatedGroup = state.groups.find((g) => g.id === state.activeGroupId);
    expect(updatedGroup.expenses).toHaveLength(0);
    expect(updatedGroup.members).toHaveLength(1);
  });

  it('persists and restores state from storage', () => {
    const storage = createMemoryStorage();
    let state = createEmptyState();
    state = hisaabReducer(state, { type: 'RENAME_GROUP', name: 'Hostel 4B', currency: 'USD' });

    saveState(state, storage);
    expect(storage.getItem(STORAGE_KEY)).toBeTruthy();

    const restored = loadState(storage);
    expect(restored.groups[0].name).toBe('Hostel 4B');
    expect(restored.groups[0].currency).toBe('USD');
  });
});
