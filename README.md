# Hisaab — Split Expenses With Your Squad

A responsive React expense-splitting web app built for **Ascent Labs (Level 2 · Task 1)**. Add people to multiple groups, log who paid and who shared each expense, edit or delete entries anytime, persist everything automatically in `localStorage`, and settle debts in the fewest possible transactions.

---

## Features

- **Multiple Groups (Level-Up Extra):** Switch between independent groups (e.g., *Goa Trip*, *Flat 302*), create new groups, rename them, and set per-group currencies (`INR ₹`, `USD $`, `EUR €`, `GBP £`).
- **Squad Member Management:** Add members, track each person's total paid, fair share, and live net balance (`Gets ₹...` / `Owes ₹...` / `Settled`), and safely guard against deleting members tied to active expenses.
- **Full Expense CRUD:** Log expenses with description, amount, payer, date, and custom participant selection (split equally among any subset of the squad), plus inline **Edit** and **Delete**.
- **Minimal-Transaction Settle-Up:** Computes exact transfers so every balance zeroes out in at most `people - 1` transactions. Includes one-click **Mark Settled** and **Copy Summary** for sharing in group chats.
- **Centralized State & `localStorage` Persistence:** All state transitions and storage synchronization live in one place (`src/store/hisaabStore.jsx`), surviving browser refreshes.

---

## How to Run Locally

**Prerequisites:** Node.js 18+ and npm.

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Run unit tests (settlement math & store persistence)
npm test

# 4. Build for production
npm run build
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser.

---

## How the Settle-Up Algorithm Works

Implemented in [`src/utils/settlement.js`](src/utils/settlement.js):

1. **Exact Integer Arithmetic (Zero-Sum Invariant)**
   - Every currency input is converted to integer minor units (paise/cents via `toCents`) to eliminate JavaScript floating-point drift (`0.1 + 0.2 !== 0.3`).
   - When an expense of `A` cents is split among `k` participants, each receives `Math.floor(A / k)` cents and the remaining `A % k` cents are distributed `1` cent at a time to the first `A % k` participants.
   - Because `paidBy` receives `+A` and participant shares sum to exactly `-A`, the sum of net balances across the group is guaranteed to be **0**.

2. **Minimal Transfer Matching (`≤ people - 1` Transactions)**
   - Members with `netCents > 0` are **creditors** (owed money) and members with `netCents < 0` are **debtors** (owe money).
   - **Pass 1 (Exact Match Optimization):** Any debtor whose owed amount exactly equals a creditor's owed credit is matched 1-to-1 immediately, settling two people in a single transfer.
   - **Pass 2 (Greedy Largest-to-Largest Matching):** Remaining debtors and creditors are sorted in descending order. At each step, the largest debtor pays `min(debt, credit)` to the largest creditor.
   - Each transfer zeroes out at least one active participant. Once at most one participant remains, their balance must be `0` by the zero-sum invariant—guaranteeing at most **`activeParticipants - 1`** (and never more than `people - 1`) total transactions.

### Sample Output (Default *Goa Trip* Group)

| Member | Paid | Fair Share | Net Balance |
| --- | ---: | ---: | ---: |
| Aarav | ₹4,100 | ₹2,050 | **+₹2,050** |
| Diya | ₹1,800 | ₹1,550 | **+₹250** |
| Kabir | ₹1,500 | ₹1,750 | **-₹250** |
| Meera | ₹0 | ₹2,050 | **-₹2,050** |

**Minimal Settle-Up Plan (2 transfers instead of 6 pairwise debts):**

```text
1. Meera pays Aarav ₹2,050
2. Kabir pays Diya  ₹250
```

---

## Project Structure

```text
AscentLabs_Hisaab/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx                   # Top-level workspace layout
    ├── index.css                 # Responsive design system (desktop & mobile)
    ├── store/
    │   ├── hisaabStore.jsx       # Centralized reducer + localStorage sync
    │   └── hisaabStore.test.js   # Store & persistence unit tests
    ├── utils/
    │   ├── settlement.js         # Integer-cent balance & minimal transfer engine
    │   └── settlement.test.js    # Algorithm & rounding unit tests
    └── components/
        ├── Header.jsx            # Brand, group switcher, create/rename/delete group
        ├── SummaryStrip.jsx      # Spend, members, entries, & transfer KPI cards
        ├── MembersPanel.jsx      # Add/remove members & per-member balances
        ├── SettleUpPanel.jsx     # Minimal transfers, Mark Settled, Copy Summary
        ├── ExpenseForm.jsx       # Add & edit expenses with participant chips
        └── ExpenseList.jsx       # Filterable, searchable expense & settlement ledger
```
