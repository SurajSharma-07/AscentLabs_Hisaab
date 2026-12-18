import { describe, expect, it } from 'vitest';
import {
  calculateMemberBalances,
  calculateMinimalTransfers,
  settleGroup,
  splitAmountEvenly,
  toCents,
} from './settlement';

describe('settlement engine', () => {
  it('distributes indivisible remainder cents so shares sum to exact total', () => {
    const shares = splitAmountEvenly(10000, ['a', 'b', 'c']);
    expect(shares).toEqual({ a: 3334, b: 3333, c: 3333 });
    expect(Object.values(shares).reduce((acc, v) => acc + v, 0)).toBe(10000);
  });

  it('maintains zero-sum net balances across arbitrary decimal expenses', () => {
    const members = [
      { id: '1', name: 'Aarav' },
      { id: '2', name: 'Diya' },
      { id: '3', name: 'Kabir' },
      { id: '4', name: 'Meera' },
    ];
    const expenses = [
      { id: 'e1', paidBy: '1', amountCents: toCents('100.01'), splitBetween: ['1', '2', '3'] },
      { id: 'e2', paidBy: '2', amountCents: toCents('250.55'), splitBetween: ['1', '2', '3', '4'] },
      { id: 'e3', paidBy: '4', amountCents: toCents('77.77'), splitBetween: ['2', '4'] },
    ];

    const { balances, transfers, balanceSumCents } = settleGroup(members, expenses);
    expect(balanceSumCents).toBe(0);
    expect(transfers.length).toBeLessThanOrEqual(members.length - 1);

    // Applying all transfers must bring every member's balance to 0
    const simulated = new Map(balances.map((b) => [b.memberId, b.netCents]));
    for (const t of transfers) {
      simulated.set(t.fromId, simulated.get(t.fromId) + t.amountCents);
      simulated.set(t.toId, simulated.get(t.toId) - t.amountCents);
    }
    for (const net of simulated.values()) {
      expect(net).toBe(0);
    }
  });

  it('pairs exact opposite balances in single transactions', () => {
    const balances = [
      { memberId: 'a', name: 'A', netCents: 50000 },
      { memberId: 'b', name: 'B', netCents: -50000 },
      { memberId: 'c', name: 'C', netCents: 30000 },
      { memberId: 'd', name: 'D', netCents: -30000 },
    ];

    const transfers = calculateMinimalTransfers(balances);
    expect(transfers).toHaveLength(2);
    expect(transfers).toEqual([
      { fromId: 'b', fromName: 'B', toId: 'a', toName: 'A', amountCents: 50000 },
      { fromId: 'd', fromName: 'D', toId: 'c', toName: 'C', amountCents: 30000 },
    ]);
  });

  it('excludes settlement entries from totalSpentCents while clearing debt', () => {
    const members = [
      { id: 'a', name: 'Alice' },
      { id: 'b', name: 'Bob' },
    ];
    const expenses = [
      { id: 'e1', paidBy: 'a', amountCents: 10000, splitBetween: ['a', 'b'], kind: 'expense' },
      { id: 's1', paidBy: 'b', amountCents: 5000, splitBetween: ['a'], kind: 'settlement' },
    ];

    const { totalSpentCents, balances } = calculateMemberBalances(members, expenses);
    expect(totalSpentCents).toBe(10000);
    expect(balances.every((b) => b.netCents === 0)).toBe(true);
  });
});
