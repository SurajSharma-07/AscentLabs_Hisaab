import { useEffect, useMemo, useState } from 'react';
import { HisaabProvider, useHisaab } from './store/hisaabStore';
import { settleGroup } from './utils/settlement';
import { Header } from './components/Header';
import { SummaryStrip } from './components/SummaryStrip';
import { MembersPanel } from './components/MembersPanel';
import { SettleUpPanel } from './components/SettleUpPanel';
import { ExpenseForm } from './components/ExpenseForm';
import { ExpenseList } from './components/ExpenseList';

function HisaabWorkspace() {
  const { activeGroup } = useHisaab();
  const [editingExpense, setEditingExpense] = useState(null);

  // Cancel any open edit when switching groups
  useEffect(() => {
    setEditingExpense(null);
  }, [activeGroup.id]);

  const { balances, transfers, totalSpentCents, balanceSumCents } = useMemo(
    () => settleGroup(activeGroup.members, activeGroup.expenses),
    [activeGroup.members, activeGroup.expenses]
  );

  return (
    <div className="app-shell">
      <Header />

      <main className="main-container">
        <SummaryStrip
          group={activeGroup}
          totalSpentCents={totalSpentCents}
          transferCount={transfers.length}
        />

        <div className="workspace-grid">
          <div className="column-stack">
            <MembersPanel group={activeGroup} balances={balances} />
            <SettleUpPanel
              group={activeGroup}
              transfers={transfers}
              balanceSumCents={balanceSumCents}
            />
          </div>

          <div className="column-stack">
            <ExpenseForm
              group={activeGroup}
              editingExpense={editingExpense}
              onCancelEdit={() => setEditingExpense(null)}
            />
            <ExpenseList
              group={activeGroup}
              editingId={editingExpense?.id || null}
              onEditExpense={(exp) => setEditingExpense(exp)}
            />
          </div>
        </div>
      </main>

      <footer className="footer">
        <span>Hisaab · State persisted locally in your browser (localStorage)</span>
        <span>Built for Ascent Labs · Level 2 Task 1</span>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <HisaabProvider>
      <HisaabWorkspace />
    </HisaabProvider>
  );
}
