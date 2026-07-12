import { motion } from 'framer-motion';
import { BarChart3, Minus, TrendingUp, TrendingDown } from 'lucide-react';
import type { FinancialMetrics } from '../../types';
import { formatCurrency, formatPct } from '../../utils/formatters';

interface MetricRowProps {
  label: string;
  value: string;
  positive?: boolean | null;
}

function MetricRow({ label, value, positive }: MetricRowProps) {
  const valueClass =
    value === '—' ? 'text-slate-500' :
    positive === true  ? 'text-brand-500' :
    positive === false ? 'text-danger-500' :
    'text-slate-100';

  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50 last:border-0">
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`text-sm font-semibold font-mono ${valueClass}`}>{value}</span>
    </div>
  );
}

interface FinancialCardsProps {
  metrics: FinancialMetrics;
}

export function FinancialCards({ metrics }: FinancialCardsProps) {
  const scoreColor =
    metrics.financialStrengthScore >= 70 ? 'text-brand-400 border-brand-500/30 bg-brand-500/10' :
    metrics.financialStrengthScore >= 50 ? 'text-warning-400 border-warning-500/30 bg-warning-500/10' :
    'text-danger-400 border-danger-500/30 bg-danger-500/10';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="terminal-card p-4 sm:p-5"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Financial Health</h3>
        </div>
        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${scoreColor} tabular-nums`}>
          {metrics.financialStrengthScore}/100
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Income Statement</p>
          <div className="bg-slate-800/50 border border-slate-700/50 rounded px-3 py-1">
            <MetricRow label="Total Revenue" value={formatCurrency(metrics.totalRevenue)} />
            <MetricRow
              label="Revenue Growth"
              value={formatPct(metrics.revenueGrowthYoY)}
              positive={metrics.revenueGrowthYoY != null ? metrics.revenueGrowthYoY > 0 : null}
            />
            <MetricRow
              label="Gross Margin"
              value={formatPct(metrics.grossMargin)}
              positive={metrics.grossMargin != null ? metrics.grossMargin > 0.3 : null}
            />
            <MetricRow
              label="Operating Margin"
              value={formatPct(metrics.operatingMargin)}
              positive={metrics.operatingMargin != null ? metrics.operatingMargin > 0 : null}
            />
            <MetricRow
              label="Net Margin"
              value={formatPct(metrics.netMargin)}
              positive={metrics.netMargin != null ? metrics.netMargin > 0 : null}
            />
          </div>
        </div>

        <div>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Balance Sheet & Cash Flow</p>
          <div className="bg-slate-800/50 border border-slate-700/50 rounded px-3 py-1">
            <MetricRow
              label="Free Cash Flow"
              value={formatCurrency(metrics.freeCashflow)}
              positive={metrics.freeCashflow != null ? metrics.freeCashflow > 0 : null}
            />
            <MetricRow label="Total Debt" value={formatCurrency(metrics.totalDebt)} />
            <MetricRow label="Total Cash" value={formatCurrency(metrics.totalCash)} />
            <MetricRow
              label="Net Debt"
              value={formatCurrency(metrics.netDebt)}
              positive={metrics.netDebt != null ? metrics.netDebt < 0 : null}
            />
            <MetricRow
              label="Earnings Growth"
              value={formatPct(metrics.earningsGrowthYoY)}
              positive={metrics.earningsGrowthYoY != null ? metrics.earningsGrowthYoY > 0 : null}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 p-3 bg-slate-900 border border-slate-700 rounded text-xs text-slate-300 leading-relaxed font-mono">
        <span className="text-slate-500 mr-2">SYS&gt;</span>
        {metrics.financialStrengthRationale}
      </div>

      {metrics.redFlags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {metrics.redFlags.map((flag, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-danger-500/10 text-danger-400 border border-danger-500/20 uppercase tracking-wide font-medium">
              ⚠ {flag}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}
