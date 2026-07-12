import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, Clock, Shield, Target, Activity } from 'lucide-react';
import type { Recommendation } from '../../types';

interface VerdictCardProps {
  recommendation: Recommendation;
  investmentScore: number;
  confidenceScore: number;
  investmentHorizon: string;
  riskCategory: string;
  companyName: string;
  ticker: string | null;
}

const REC_CONFIG: Record<Recommendation, {
  label: string; color: string; bg: string; border: string; Icon: typeof TrendingUp;
}> = {
  STRONG_BUY:  { label: 'STRONG BUY',  color: 'text-brand-400',  bg: 'bg-brand-500/10',   border: 'border-brand-500/30',   Icon: TrendingUp },
  BUY:         { label: 'BUY',          color: 'text-teal-400',   bg: 'bg-teal-500/10',    border: 'border-teal-500/30',    Icon: TrendingUp },
  HOLD:        { label: 'HOLD',         color: 'text-warning-400',bg: 'bg-warning-500/10', border: 'border-warning-500/30', Icon: Minus },
  SELL:        { label: 'SELL',         color: 'text-danger-400', bg: 'bg-danger-400/10',  border: 'border-danger-400/30',  Icon: TrendingDown },
  STRONG_SELL: { label: 'STRONG SELL',  color: 'text-danger-500', bg: 'bg-danger-600/10',  border: 'border-danger-600/30',  Icon: TrendingDown },
};

function ScoreBar({ score, label, delay = 0 }: { score: number; label: string; delay?: number }) {
  const colorClass = score >= 65 ? 'bg-brand-500' : score >= 45 ? 'bg-warning-500' : 'bg-danger-500';

  return (
    <div className="flex flex-col gap-1 w-full max-w-[200px]">
      <div className="flex justify-between items-end mb-1">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{label}</span>
        <span className="text-lg font-bold text-slate-50 tabular-nums leading-none">{score}<span className="text-xs text-slate-500">/100</span></span>
      </div>
      <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-700/50">
        <motion.div
          className={`h-full ${colorClass}`}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: 'easeOut', delay }}
        />
      </div>
    </div>
  );
}

function MetaPill({ icon: Icon, label, value, colorClass = 'text-slate-300' }: {
  icon: typeof Clock; label: string; value: string; colorClass?: string;
}) {
  return (
    <div className="flex flex-col gap-1 bg-slate-900/50 border border-slate-700/50 rounded p-3 min-w-[140px]">
      <div className="flex items-center gap-1.5">
        <Icon className={`w-3.5 h-3.5 ${colorClass}`} />
        <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">{label}</span>
      </div>
      <span className="text-sm font-semibold text-slate-100 capitalize">{value}</span>
    </div>
  );
}

export function VerdictCard({
  recommendation, investmentScore, confidenceScore,
  investmentHorizon, riskCategory, companyName, ticker,
}: VerdictCardProps) {
  const cfg = REC_CONFIG[recommendation];
  const Icon = cfg.Icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="terminal-card overflow-hidden"
    >
      <div className={`h-1 w-full ${
        recommendation === 'STRONG_BUY' || recommendation === 'BUY' ? 'bg-brand-500' :
        recommendation === 'HOLD' ? 'bg-warning-500' : 'bg-danger-500'
      }`} />

      <div className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-baseline gap-3">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight">{companyName}</h2>
              {ticker && (
                <span className="text-sm font-mono px-2 py-0.5 bg-slate-800 border border-slate-600 rounded text-slate-300">
                  {ticker}
                </span>
              )}
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded border ${cfg.bg} ${cfg.border} self-start`}>
            <Icon className={`w-4 h-4 ${cfg.color}`} />
            <span className={`text-sm font-bold tracking-wider ${cfg.color}`}>{cfg.label}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-6 sm:gap-12 py-5 border-t border-b border-slate-700 mb-6 bg-slate-800/50 px-2 rounded">
          <ScoreBar score={investmentScore} label="Investment Score" delay={0.1} />
          <div className="hidden sm:block w-px bg-slate-700 h-10 self-center" />
          <ScoreBar score={confidenceScore} label="Confidence Score" delay={0.3} />
        </div>

        <div className="flex flex-wrap gap-3">
          <MetaPill icon={Clock} label="Horizon" value={investmentHorizon.replace(/_/g, ' ')} colorClass="text-brand-400" />
          <MetaPill icon={Shield} label="Risk Profile" value={`${riskCategory} risk`}
            colorClass={riskCategory === 'conservative' ? 'text-brand-500' : riskCategory === 'aggressive' ? 'text-danger-500' : 'text-warning-500'}
          />
          <MetaPill icon={Activity} label="Report Type" value="Equity Research" colorClass="text-teal-400" />
        </div>
      </div>
    </motion.div>
  );
}
