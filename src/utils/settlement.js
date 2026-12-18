/**
 * Hisaab Settlement Engine
 *
 * Uses integer minor-unit arithmetic (paise / cents) to prevent IEEE-754
 * floating-point rounding drift and guarantees that:
 *   1. Total net balances across every group always sum to exactly 0.
 *   2. Suggested settle-up transfers never exceed (activeParticipants - 1).
 */

export const CURRENCIES = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
};

/**
 * Converts a decimal currency amount (number or string) to integer minor units (cents/paise).
 * @param {number|string} amount
 * @returns {number}
 */
export function toCents(amount) {
  const numeric = typeof amount === 'string' ? Number.parseFloat(amount) : Number(amount);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 100);
}

/**
 * Converts integer minor units back to a decimal number.
 * @param {number} cents
 * @returns {number}
 */
export function fromCents(cents) {
  return Math.round(cents) / 100;
}

/**
 * Formats an integer cents value using the selected currency.
 * @param {number} cents
 * @param {string} currencyCode
 * @returns {string}
 */
export function formatMoney(cents, currencyCode = 'INR') {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const absCents = Math.abs(Math.round(cents));
  const hasDecimals = absCents % 100 !== 0;

  const formatted = new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(absCents / 100);

  return cents < 0 ? `-${formatted}` : formatted;
}

/**
 * Splits `amountCents` as evenly as possible among `participantIds`.
 * Any remainder cents (at most participantIds.length - 1) are distributed
 * 1 cent at a time to the first participants so the shares sum to `amountCents` exactly.
 *
 * @param {number} amountCents
 * @param {string[]} participantIds
 * @returns {Record<string, number>} Map of memberId -> shareCents
 */
export function splitAmountEvenly(amountCents, participantIds) {
  if (!participantIds || participantIds.length === 0 || amountCents <= 0) {
    return {};
  }

  const count = participantIds.length;
  const baseShare = Math.floor(amountCents / count);
  const remainder = amountCents % count;

  const shares = {};
  participantIds.forEach((id, index) => {
    shares[id] = baseShare + (index < remainder ? 1 : 0);
  });
  return shares;
}

/**
 * Computes per-member totals and net balances for a group.
 * Positive netCents means the member is owed money (creditor).
 * Negative netCents means the member owes money (debtor).
 *
 * @param {Array<{id: string, name: string}>} members
 * @param {Array<{id: string, paidBy: string, amountCents: number, splitBetween?: string[], kind?: 'expense'|'settlement'}>} expenses
 * @returns {{
 *   balances: Array<{ memberId: string, name: string, paidCents: number, shareCents: number, netCents: number }>,
 *   totalSpentCents: number,
 *   balanceSumCents: number
 * }}
 */
export function calculateMemberBalances(members, expenses) {
  const memberIds = members.map((m) => m.id);
  const memberSet = new Set(memberIds);

  const ledger = new Map();
  members.forEach((m) => {
    ledger.set(m.id, {
      memberId: m.id,
      name: m.name,
      paidCents: 0,
      shareCents: 0,
      netCents: 0,
    });
  });

  let totalSpentCents = 0;

  for (const expense of expenses) {
    const amountCents = Math.max(0, Math.round(expense.amountCents || 0));
    if (amountCents === 0 || !memberSet.has(expense.paidBy)) {
      continue;
    }

    const rawParticipants =
      Array.isArray(expense.splitBetween) && expense.splitBetween.length > 0
        ? expense.splitBetween.filter((id) => memberSet.has(id))
        : memberIds;

    // Deduplicate participants while preserving order
    const participants = [...new Set(rawParticipants)];
    if (participants.length === 0) {
      continue;
    }

    if (expense.kind !== 'settlement') {
      totalSpentCents += amountCents;
    }

    const payerEntry = ledger.get(expense.paidBy);
    payerEntry.paidCents += amountCents;
    payerEntry.netCents += amountCents;

    const shares = splitAmountEvenly(amountCents, participants);
    for (const [participantId, shareCents] of Object.entries(shares)) {
      const entry = ledger.get(participantId);
      if (entry) {
        entry.shareCents += shareCents;
        entry.netCents -= shareCents;
      }
    }
  }

  const balances = Array.from(ledger.values());
  const balanceSumCents = balances.reduce((acc, item) => acc + item.netCents, 0);

  return {
    balances,
    totalSpentCents,
    balanceSumCents,
  };
}

/**
 * Computes a minimal set of settle-up transfers from member balances.
 *
 * Strategy:
 * 1. Separate non-zero balances into creditors (netCents > 0) and debtors (netCents < 0).
 * 2. Pair exact-match amounts first so two people with equal & opposite balances
 *    settle in a single transaction instead of splitting across others.
 * 3. Greedily match the largest remaining debtor with the largest remaining creditor,
 *    settling `min(debt, credit)` at each step. Each step zeroes out at least one
 *    participant, guaranteeing at most (activeParticipants - 1) transactions.
 *
 * @param {Array<{ memberId: string, name: string, netCents: number }>} balances
 * @returns {Array<{ fromId: string, fromName: string, toId: string, toName: string, amountCents: number }>}
 */
export function calculateMinimalTransfers(balances) {
  const creditors = [];
  const debtors = [];

  for (const b of balances) {
    if (b.netCents > 0) {
      creditors.push({ id: b.memberId, name: b.name, amount: b.netCents });
    } else if (b.netCents < 0) {
      debtors.push({ id: b.memberId, name: b.name, amount: Math.abs(b.netCents) });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
  debtors.sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));

  const transfers = [];

  // Pass 1: Match exact opposite balances directly (1-to-1)
  for (let dIdx = 0; dIdx < debtors.length; dIdx++) {
    const debtor = debtors[dIdx];
    if (debtor.amount === 0) continue;

    const exactCreditorIdx = creditors.findIndex((c) => c.amount === debtor.amount);
    if (exactCreditorIdx !== -1) {
      const creditor = creditors[exactCreditorIdx];
      transfers.push({
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amountCents: debtor.amount,
      });
      debtor.amount = 0;
      creditor.amount = 0;
    }
  }

  // Filter out people settled by exact matches
  const activeCreditors = creditors.filter((c) => c.amount > 0);
  const activeDebtors = debtors.filter((d) => d.amount > 0);

  // Pass 2: Greedy largest-debtor to largest-creditor matching
  while (activeCreditors.length > 0 && activeDebtors.length > 0) {
    activeCreditors.sort((a, b) => b.amount - a.amount);
    activeDebtors.sort((a, b) => b.amount - a.amount);

    const creditor = activeCreditors[0];
    const debtor = activeDebtors[0];
    const transferAmount = Math.min(creditor.amount, debtor.amount);

    transfers.push({
      fromId: debtor.id,
      fromName: debtor.name,
      toId: creditor.id,
      toName: creditor.name,
      amountCents: transferAmount,
    });

    creditor.amount -= transferAmount;
    debtor.amount -= transferAmount;

    if (creditor.amount === 0) activeCreditors.shift();
    if (debtor.amount === 0) activeDebtors.shift();
  }

  return transfers;
}

/**
 * Convenience wrapper returning complete group settlement analysis.
 */
export function settleGroup(members, expenses) {
  const { balances, totalSpentCents, balanceSumCents } = calculateMemberBalances(members, expenses);
  const transfers = calculateMinimalTransfers(balances);
  return {
    balances,
    transfers,
    totalSpentCents,
    balanceSumCents,
  };
}
