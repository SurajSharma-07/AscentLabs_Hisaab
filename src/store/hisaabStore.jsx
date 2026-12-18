import { createContext, useContext, useEffect, useReducer } from 'react';

export const STORAGE_KEY = 'ascentlabs_hisaab_v1';

/**
 * Generates a short collision-resistant ID without external dependencies.
 */
export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Creates starter sample data showcasing multiple groups (trip + flat)
 * so first-time visitors immediately see live balances and minimal transfers.
 */
export function createDemoState() {
  const now = Date.now();
  return {
    activeGroupId: 'grp_goa',
    groups: [
      {
        id: 'grp_goa',
        name: 'Goa Trip',
        currency: 'INR',
        createdAt: now - 86400000 * 3,
        members: [
          { id: 'm_aarav', name: 'Aarav' },
          { id: 'm_diya', name: 'Diya' },
          { id: 'm_kabir', name: 'Kabir' },
          { id: 'm_meera', name: 'Meera' },
        ],
        expenses: [
          {
            id: 'exp_1',
            title: 'Beach Shack Dinner',
            amountCents: 320000,
            paidBy: 'm_aarav',
            splitBetween: ['m_aarav', 'm_diya', 'm_kabir', 'm_meera'],
            date: '2026-12-14',
            kind: 'expense',
            createdAt: now - 86400000 * 3,
          },
          {
            id: 'exp_2',
            title: 'Scooter Rentals (2 days)',
            amountCents: 180000,
            paidBy: 'm_diya',
            splitBetween: ['m_aarav', 'm_diya', 'm_kabir', 'm_meera'],
            date: '2026-12-15',
            kind: 'expense',
            createdAt: now - 86400000 * 2,
          },
          {
            id: 'exp_3',
            title: 'Ferry & Water Sports',
            amountCents: 150000,
            paidBy: 'm_kabir',
            splitBetween: ['m_aarav', 'm_kabir', 'm_meera'],
            date: '2026-12-15',
            kind: 'expense',
            createdAt: now - 86400000,
          },
          {
            id: 'exp_4',
            title: 'Airport Cab Split',
            amountCents: 90000,
            paidBy: 'm_aarav',
            splitBetween: ['m_aarav', 'm_diya', 'm_meera'],
            date: '2026-12-16',
            kind: 'expense',
            createdAt: now - 43200000,
          },
        ],
      },
      {
        id: 'grp_flat',
        name: 'Flat 302',
        currency: 'INR',
        createdAt: now - 86400000 * 5,
        members: [
          { id: 'm_rohan', name: 'Rohan' },
          { id: 'm_sana', name: 'Sana' },
          { id: 'm_vikram', name: 'Vikram' },
        ],
        expenses: [
          {
            id: 'exp_f1',
            title: 'Wi-Fi & Electricity Bill',
            amountCents: 245000,
            paidBy: 'm_rohan',
            splitBetween: ['m_rohan', 'm_sana', 'm_vikram'],
            date: '2026-12-10',
            kind: 'expense',
            createdAt: now - 86400000 * 4,
          },
          {
            id: 'exp_f2',
            title: 'Groceries & Drinking Water',
            amountCents: 125000,
            paidBy: 'm_sana',
            splitBetween: ['m_rohan', 'm_sana', 'm_vikram'],
            date: '2026-12-12',
            kind: 'expense',
            createdAt: now - 86400000 * 2,
          },
        ],
      },
    ],
  };
}

export function createEmptyState() {
  const groupId = createId('grp');
  return {
    activeGroupId: groupId,
    groups: [
      {
        id: groupId,
        name: 'My Squad',
        currency: 'INR',
        createdAt: Date.now(),
        members: [],
        expenses: [],
      },
    ],
  };
}

/**
 * Loads persisted state from localStorage safely, validating schema shape.
 */
export function loadState(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) return createDemoState();

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDemoState();

    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.groups) ||
      parsed.groups.length === 0 ||
      typeof parsed.activeGroupId !== 'string'
    ) {
      return createDemoState();
    }

    const validActive = parsed.groups.some((g) => g.id === parsed.activeGroupId);
    return {
      activeGroupId: validActive ? parsed.activeGroupId : parsed.groups[0].id,
      groups: parsed.groups.map((g) => ({
        id: String(g.id),
        name: String(g.name || 'Untitled Group'),
        currency: g.currency || 'INR',
        createdAt: g.createdAt || Date.now(),
        members: Array.isArray(g.members) ? g.members : [],
        expenses: Array.isArray(g.expenses) ? g.expenses : [],
      })),
    };
  } catch {
    return createDemoState();
  }
}

/**
 * Persists the entire state snapshot to localStorage.
 */
export function saveState(state, storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function updateActiveGroup(state, updater) {
  return {
    ...state,
    groups: state.groups.map((group) =>
      group.id === state.activeGroupId ? updater(group) : group
    ),
  };
}

/**
 * Central reducer handling all group, member, expense, and settlement mutations.
 */
export function hisaabReducer(state, action) {
  switch (action.type) {
    case 'SELECT_GROUP': {
      const exists = state.groups.some((g) => g.id === action.groupId);
      if (!exists) return state;
      return { ...state, activeGroupId: action.groupId };
    }

    case 'CREATE_GROUP': {
      const name = String(action.name || '').trim();
      if (!name) return state;
      const newGroup = {
        id: createId('grp'),
        name,
        currency: action.currency || 'INR',
        createdAt: Date.now(),
        members: [],
        expenses: [],
      };
      return {
        ...state,
        activeGroupId: newGroup.id,
        groups: [...state.groups, newGroup],
      };
    }

    case 'RENAME_GROUP': {
      const name = String(action.name || '').trim();
      if (!name) return state;
      return {
        ...state,
        groups: state.groups.map((g) =>
          g.id === (action.groupId || state.activeGroupId)
            ? { ...g, name, currency: action.currency || g.currency }
            : g
        ),
      };
    }

    case 'SET_CURRENCY': {
      return updateActiveGroup(state, (group) => ({
        ...group,
        currency: action.currency,
      }));
    }

    case 'DELETE_GROUP': {
      if (state.groups.length <= 1) {
        return createEmptyState();
      }
      const remaining = state.groups.filter((g) => g.id !== action.groupId);
      const nextActive =
        state.activeGroupId === action.groupId ? remaining[0].id : state.activeGroupId;
      return {
        ...state,
        activeGroupId: nextActive,
        groups: remaining,
      };
    }

    case 'ADD_MEMBER': {
      const name = String(action.name || '').trim();
      if (!name) return state;

      return updateActiveGroup(state, (group) => {
        const duplicate = group.members.some(
          (m) => m.name.toLowerCase() === name.toLowerCase()
        );
        if (duplicate) return group;

        return {
          ...group,
          members: [...group.members, { id: createId('m'), name }],
        };
      });
    }

    case 'REMOVE_MEMBER': {
      return updateActiveGroup(state, (group) => {
        const isUsedInExpenses = group.expenses.some(
          (exp) =>
            exp.paidBy === action.memberId ||
            (Array.isArray(exp.splitBetween) && exp.splitBetween.includes(action.memberId))
        );
        if (isUsedInExpenses) return group;

        return {
          ...group,
          members: group.members.filter((m) => m.id !== action.memberId),
        };
      });
    }

    case 'ADD_EXPENSE': {
      const title = String(action.title || '').trim();
      const amountCents = Math.round(action.amountCents || 0);
      if (!title || amountCents <= 0 || !action.paidBy) return state;

      return updateActiveGroup(state, (group) => {
        const validMemberIds = new Set(group.members.map((m) => m.id));
        if (!validMemberIds.has(action.paidBy)) return group;

        const splitBetween =
          Array.isArray(action.splitBetween) && action.splitBetween.length > 0
            ? action.splitBetween.filter((id) => validMemberIds.has(id))
            : group.members.map((m) => m.id);

        if (splitBetween.length === 0) return group;

        const newExpense = {
          id: createId('exp'),
          title,
          amountCents,
          paidBy: action.paidBy,
          splitBetween: [...new Set(splitBetween)],
          date: action.date || new Date().toISOString().slice(0, 10),
          kind: action.kind === 'settlement' ? 'settlement' : 'expense',
          createdAt: Date.now(),
        };

        return {
          ...group,
          expenses: [newExpense, ...group.expenses],
        };
      });
    }

    case 'UPDATE_EXPENSE': {
      const title = String(action.title || '').trim();
      const amountCents = Math.round(action.amountCents || 0);
      if (!action.id || !title || amountCents <= 0 || !action.paidBy) return state;

      return updateActiveGroup(state, (group) => {
        const validMemberIds = new Set(group.members.map((m) => m.id));
        if (!validMemberIds.has(action.paidBy)) return group;

        const splitBetween =
          Array.isArray(action.splitBetween) && action.splitBetween.length > 0
            ? action.splitBetween.filter((id) => validMemberIds.has(id))
            : group.members.map((m) => m.id);

        if (splitBetween.length === 0) return group;

        return {
          ...group,
          expenses: group.expenses.map((exp) =>
            exp.id === action.id
              ? {
                  ...exp,
                  title,
                  amountCents,
                  paidBy: action.paidBy,
                  splitBetween: [...new Set(splitBetween)],
                  date: action.date || exp.date,
                }
              : exp
          ),
        };
      });
    }

    case 'DELETE_EXPENSE': {
      return updateActiveGroup(state, (group) => ({
        ...group,
        expenses: group.expenses.filter((exp) => exp.id !== action.id),
      }));
    }

    case 'RECORD_SETTLEMENT': {
      const amountCents = Math.round(action.amountCents || 0);
      if (!action.fromId || !action.toId || amountCents <= 0) return state;

      return updateActiveGroup(state, (group) => {
        const fromMember = group.members.find((m) => m.id === action.fromId);
        const toMember = group.members.find((m) => m.id === action.toId);
        if (!fromMember || !toMember) return group;

        const settlementExpense = {
          id: createId('stl'),
          title: `Settled: ${fromMember.name} → ${toMember.name}`,
          amountCents,
          paidBy: action.fromId,
          splitBetween: [action.toId],
          date: new Date().toISOString().slice(0, 10),
          kind: 'settlement',
          createdAt: Date.now(),
        };

        return {
          ...group,
          expenses: [settlementExpense, ...group.expenses],
        };
      });
    }

    case 'LOAD_DEMO':
      return createDemoState();

    case 'RESET_EMPTY':
      return createEmptyState();

    default:
      return state;
  }
}

const HisaabContext = createContext(null);

/**
 * Single provider centralizing application state and localStorage synchronization.
 */
export function HisaabProvider({ children }) {
  const [state, dispatch] = useReducer(hisaabReducer, undefined, () => loadState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  const activeGroup =
    state.groups.find((g) => g.id === state.activeGroupId) || state.groups[0];

  return (
    <HisaabContext.Provider value={{ state, activeGroup, dispatch }}>
      {children}
    </HisaabContext.Provider>
  );
}

export function useHisaab() {
  const ctx = useContext(HisaabContext);
  if (!ctx) {
    throw new Error('useHisaab must be used inside a HisaabProvider');
  }
  return ctx;
}
