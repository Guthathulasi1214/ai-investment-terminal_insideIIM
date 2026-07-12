import { motion } from 'framer-motion';
import { Scale, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { ValuationMetrics } from '../../types';

interface ValuationPanelProps {
  metrics: ValuationMetrics;
}

function Multiple({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50 last:border-0">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-sm font-mono font-semibold text-slate-100">
        {value !== null && value !== undefined ? value.toFixed(1) + 'x' : '—'}
      </span>
    </div>
  );
}

const PEERS_CONFIG = {
  premium:  { Icon: TrendingUp,   color: 'text-danger-400 border-danger-500/20 bg-danger-500/10',   label: 'Premium to Peers' },
  fair:     { Icon: Minus,        color: 'text-warning-400 border-warning-500/20 bg-warning-500/10', label: 'Fairly Valued' },
  discount: { Icon: TrendingDown, color: 'text-brand-500 border-brand-500/20 bg-brand-500/10',     label: 'Discount to Peers' },
};

export function ValuationPanel({ metrics }: ValuationPanelProps) {
  const peerConfig = PEERS_CONFIG[metrics.valuationVsPeers] ?? PEERS_CONFIG.fair;
  const PeerIcon = peerConfig.Icon;
  const scoreColor = metrics.valuationScore >= 65
    ? 'text-brand-400 border-brand-500/30 bg-brand-500/10'
    : metrics.valuationScore >= 45
    ? 'text-warning-400 border-warning-500/30 bg-warning-500/10'
    : 'text-danger-400 border-danger-500/30 bg-danger-500/10';

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Valuation Analysis</h3>
        </div>
        <span className={`text-xs font-bold px-2 py-0.5 rounded border ${scoreColor} tabular-nums`}>
          {metrics.valuationScore}/100
        </span>
      </div>

      <div className={`flex items-center gap-2 px-3 py-2 rounded border mb-4 ${peerConfig.color}`}>
        <PeerIcon className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-wide">{peerConfig.label}</span>
        {metrics.premiumDiscountPct !== null && metrics.premiumDiscountPct !== undefined && (
          <span className="text-[10px] font-mono ml-auto">
            {metrics.premiumDiscountPct > 0 ? '+' : ''}{metrics.premiumDiscountPct.toFixed(0)}% vs sector avg
          </span>
        )}
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded px-3 py-1 mb-4">
        <Multiple label="Trailing P/E" value={metrics.trailingPE} />
        <Multiple label="Forward P/E" value={metrics.forwardPE} />
        <Multiple label="EV/EBITDA" value={metrics.evToEbitda} />
        <Multiple label="PEG Ratio" value={metrics.pegRatio} />
      </div>

      {(metrics.dcfEstimate || metrics.impliedUpdownside) && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {metrics.dcfEstimate && (
            <div className="p-3 border border-slate-700 bg-slate-900 rounded">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Intrinsic Value</p>
              <p className="text-sm text-slate-100 font-mono font-semibold">{metrics.dcfEstimate}</p>
            </div>
          )}
          {metrics.impliedUpdownside && (
            <div className="p-3 border border-slate-700 bg-slate-900 rounded">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Implied Upside</p>
              <p className="text-sm text-slate-100 font-mono font-semibold">{metrics.impliedUpdownside}</p>
            </div>
          )}
        </div>
      )}

      <div className="p-3 bg-slate-900 border border-slate-700 rounded text-xs text-slate-300 leading-relaxed font-mono">
        <span className="text-slate-500 mr-2">SYS&gt;</span>
        {metrics.valuationRationale}
      </div>
    </motion.div>
  );
}
