import { motion } from 'framer-motion';
import { MessageSquare, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { SentimentAnalysis } from '../../types';
import { formatOwnershipPct } from '../../utils/formatters';

interface SentimentPanelProps {
  sentiment: SentimentAnalysis;
}

const TREND_CONFIG = {
  improving:     { Icon: TrendingUp,  color: 'text-brand-500', label: 'IMPROVING'     },
  stable:        { Icon: Minus,        color: 'text-warning-400',   label: 'STABLE'        },
  deteriorating: { Icon: TrendingDown, color: 'text-danger-500',     label: 'DETERIORATING' },
};

export function SentimentPanel({ sentiment }: SentimentPanelProps) {
  const trend = TREND_CONFIG[sentiment.sentimentTrend as keyof typeof TREND_CONFIG] ?? TREND_CONFIG.stable;
  const TrendIcon = trend.Icon;

  const instOwnership  = formatOwnershipPct(sentiment.institutionalOwnership);
  const shortInt       = formatOwnershipPct(sentiment.shortInterest);

  const scoreColor = sentiment.sentimentScore >= 65 ? 'bg-brand-500' : sentiment.sentimentScore >= 45 ? 'bg-warning-500' : 'bg-danger-500';

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Market Sentiment</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <TrendIcon className={`w-3.5 h-3.5 ${trend.color}`} />
          <span className={`text-[10px] font-bold tracking-wider ${trend.color}`}>{trend.label}</span>
        </div>
      </div>

      <div className="mb-6 space-y-1">
        <div className="flex justify-between items-end mb-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Overall Sentiment</span>
          <span className="text-lg font-bold text-slate-50 tabular-nums leading-none">
            {sentiment.sentimentScore}<span className="text-xs text-slate-500">/100</span>
          </span>
        </div>
        <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-700/50">
          <motion.div
            className={`h-full ${scoreColor}`}
            initial={{ width: 0 }}
            animate={{ width: `${sentiment.sentimentScore}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-5">
        {sentiment.analystRating && (
          <div className="bg-slate-800 border border-slate-700 rounded p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Analyst Consensus</p>
            <p className="text-sm font-bold text-slate-100 uppercase">{sentiment.analystRating}</p>
            {sentiment.analystCount && (
              <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wide">Based on {sentiment.analystCount} analysts</p>
            )}
          </div>
        )}
        {sentiment.analystPriceTarget != null && (
          <div className="bg-slate-800 border border-slate-700 rounded p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">12M Price Target</p>
            <p className="text-sm font-bold text-slate-100 font-mono">${sentiment.analystPriceTarget.toFixed(2)}</p>
          </div>
        )}
        {instOwnership !== '—' && (
          <div className="bg-slate-800 border border-slate-700 rounded p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Inst. Ownership</p>
            <p className="text-sm font-bold text-slate-100 font-mono">{instOwnership}</p>
          </div>
        )}
        {shortInt !== '—' && (
          <div className="bg-slate-800 border border-slate-700 rounded p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Short Interest</p>
            <p className="text-sm font-bold text-slate-100 font-mono">{shortInt}</p>
          </div>
        )}
      </div>

      <div className="p-3 bg-slate-900 border border-slate-700 rounded mb-4">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Social / Retail Sentiment</p>
        <p className="text-sm text-slate-200 font-semibold uppercase tracking-wide">
          {sentiment.socialSentiment.replace(/_/g, ' ')}
        </p>
      </div>

      <div className="p-3 bg-slate-900 border border-slate-700 rounded text-xs text-slate-300 leading-relaxed font-mono">
        <span className="text-slate-500 mr-2">SYS&gt;</span>
        {sentiment.sentimentSummary}
      </div>
    </motion.div>
  );
}
