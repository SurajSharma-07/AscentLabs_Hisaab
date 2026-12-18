import { useState } from 'react';
import { ArrowRight, CheckCircle2, Copy, Check, Sparkles } from 'lucide-react';
import { formatMoney } from '../utils/settlement';
import { useHisaab } from '../store/hisaabStore';

export function SettleUpPanel({ group, transfers, balanceSumCents }) {
  const { dispatch } = useHisaab();
  const [copied, setCopied] = useState(false);

  async function handleCopySummary() {
    const lines = [
      `Hisaab Settle-Up — ${group.name}`,
      ...(transfers.length === 0
        ? ['Everyone is settled up!']
        : transfers.map(
            (t, idx) =>
              `${idx + 1}. ${t.fromName} pays ${t.toName} ${formatMoney(
                t.amountCents,
                group.currency
              )}`
          )),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-group">
          <Sparkles size={18} color="#4f46e5" />
          <h2 className="card-title">Settle-Up Plan</h2>
        </div>
        {transfers.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCopySummary}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy Summary'}
          </button>
        )}
      </div>

      <div className="card-body">
        {transfers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon" style={{ color: '#059669' }}>
              <CheckCircle2 size={20} />
            </div>
            <strong>
              {group.expenses.length === 0
                ? 'Nothing to settle yet'
                : 'Everyone is completely settled up!'}
            </strong>
            <p>
              {group.expenses.length === 0
                ? 'Log expenses on the right to calculate the fewest settle-up transfers.'
                : 'All member balances equal zero.'}
            </p>
          </div>
        ) : (
          <div className="transfer-list">
            {transfers.map((transfer) => (
              <div
                key={`${transfer.fromId}_${transfer.toId}`}
                className="transfer-card"
              >
                <div className="transfer-route">
                  <span>{transfer.fromName}</span>
                  <span className="transfer-arrow" aria-hidden="true">
                    <ArrowRight size={15} />
                  </span>
                  <span>{transfer.toName}</span>
                </div>

                <div className="transfer-right">
                  <span className="transfer-amount mono">
                    {formatMoney(transfer.amountCents, group.currency)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-emerald btn-sm"
                    onClick={() =>
                      dispatch({
                        type: 'RECORD_SETTLEMENT',
                        fromId: transfer.fromId,
                        toId: transfer.toId,
                        amountCents: transfer.amountCents,
                      })
                    }
                    title={`Record ${transfer.fromName} paying ${transfer.toName}`}
                  >
                    Mark Settled
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="zero-sum-banner">
          <span>
            Zero-sum invariant:{' '}
            <strong className="mono">
              {formatMoney(balanceSumCents, group.currency)}
            </strong>
          </span>
          <span>
            {transfers.length} transfer{transfers.length === 1 ? '' : 's'} (max{' '}
            {Math.max(0, group.members.length - 1)})
          </span>
        </div>
      </div>
    </section>
  );
}
