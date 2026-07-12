import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';
import type { ConfidenceBreakdown } from '../../types';

interface ConfidenceBreakdownPanelProps {
  breakdown: ConfidenceBreakdown;
  explanation: string;
}

const FACTOR_LABELS: Record<keyof Omit<ConfidenceBreakdown, 'totalConfidence'>, string> = {
  financialHealth: 'Financial Health',
  riskAssessment: 'Risk Assessment',
  newsSentiment: 'News Sentiment',
  valuation: 'Valuation',
  competition: 'Competition',
  management: 'Management',
  marketSentiment: 'Market Sentiment',
};

export function ConfidenceBreakdownPanel({ breakdown, explanation }: ConfidenceBreakdownPanelProps) {
  const factors = Object.entries(FACTOR_LABELS).map(([key, label]) => {
    const item = breakdown[key as keyof Omit<ConfidenceBreakdown, 'totalConfidence'>];
    return { key, label, ...item };
  });

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Confidence Vector Analysis</h3>
        </div>
        <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-1 rounded">
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Total Confidence</span>
          <span className="text-lg font-bold text-teal-400 font-mono">{breakdown.totalConfidence}/100</span>
        </div>
      </div>

      <div className="space-y-4">
        {factors.map(({ key, label, score, weight, weightedScore, rationale }, i) => (
          <div key={key} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">{label}</span>
              <div className="flex items-center gap-3 text-right">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest">W: {(weight * 100).toFixed(0)}%</span>
                <span className="font-mono text-xs font-semibold text-slate-300 w-12 text-right">{score}<span className="text-[10px] text-slate-600">/100</span></span>
                <span className="font-mono text-xs font-bold text-teal-400 w-12 text-right">+{weightedScore.toFixed(1)}</span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="relative h-1 bg-slate-900 rounded overflow-hidden border border-slate-700/50">
              <motion.div
                className="absolute left-0 top-0 h-full bg-teal-500"
                style={{ width: '0%' }}
                animate={{ width: `${score}%` }}
                transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 + i * 0.05 }}
              />
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed font-mono">
              <span className="text-slate-600 mr-2">&gt;</span>
              {rationale}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-700">
        <p className="text-xs text-slate-400 leading-relaxed font-mono bg-slate-900 border border-slate-700 rounded p-3">
          <span className="text-slate-600 block mb-1 uppercase tracking-widest text-[10px]">Synthesis_</span>
          {explanation}
        </p>
      </div>
    </motion.div>
  );
}
