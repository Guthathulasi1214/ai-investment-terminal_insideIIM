import { motion } from 'framer-motion';
import { Newspaper, ExternalLink } from 'lucide-react';
import type { NewsAnalysis } from '../../types';
import { formatDate } from '../../utils/formatters';

interface NewsCardsProps {
  analysis: NewsAnalysis;
}

const SENTIMENT_CONFIG = {
  very_positive: { label: 'V. POSITIVE', cls: 'bg-brand-500/10 text-brand-500 border-brand-500/30' },
  positive:      { label: 'POSITIVE',    cls: 'bg-teal-500/10 text-teal-400 border-teal-500/30' },
  neutral:       { label: 'NEUTRAL',     cls: 'bg-slate-800 text-slate-400 border-slate-700' },
  negative:      { label: 'NEGATIVE',    cls: 'bg-danger-400/10 text-danger-400 border-danger-400/30' },
  very_negative: { label: 'V. NEGATIVE', cls: 'bg-danger-600/10 text-danger-500 border-danger-600/30' },
};

const IMPACT_CONFIG = {
  high:   { cls: 'text-danger-500',   dot: 'bg-danger-500' },
  medium: { cls: 'text-warning-400', dot: 'bg-warning-400' },
  low:    { cls: 'text-slate-500',   dot: 'bg-slate-500' },
};

export function NewsCards({ analysis }: NewsCardsProps) {
  const overallSentiment = SENTIMENT_CONFIG[analysis.overallNewsSentiment as keyof typeof SENTIMENT_CONFIG] ?? SENTIMENT_CONFIG.neutral;

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Newspaper className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Market News</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] px-2 py-0.5 rounded border font-bold tracking-wider ${overallSentiment.cls}`}>
            {overallSentiment.label}
          </span>
          <span className="text-xs font-mono font-bold text-slate-400 border border-slate-700 bg-slate-800 px-2 py-0.5 rounded">
            {analysis.newsSentimentScore}/100
          </span>
        </div>
      </div>

      {analysis.keyThemes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {analysis.keyThemes.map((theme, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-medium">
              {theme}
            </span>
          ))}
        </div>
      )}

      <div className="space-y-3 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
        {analysis.newsItems.slice(0, 8).map((item, i) => {
          const sentiment = SENTIMENT_CONFIG[item.sentiment as keyof typeof SENTIMENT_CONFIG] ?? SENTIMENT_CONFIG.neutral;
          const impact    = IMPACT_CONFIG[item.impact as keyof typeof IMPACT_CONFIG] ?? IMPACT_CONFIG.low;
          const dateStr   = item.date ? formatDate(item.date) : null;
          const showDate  = dateStr && dateStr !== 'Date unavailable';

          return (
            <div key={i} className="p-3 bg-slate-900 border border-slate-700/50 rounded">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${impact.dot}`} />
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${impact.cls}`}>{item.impact} IMPACT</span>
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold tracking-wider ${sentiment.cls}`}>{sentiment.label}</span>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">{item.category}</span>
                </div>
                {showDate && (
                  <span className="text-[10px] text-slate-500 font-mono tracking-tighter">{dateStr}</span>
                )}
              </div>
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-1.5 group">
                <p className="text-sm font-semibold text-slate-200 group-hover:text-teal-400 transition-colors leading-snug flex-1">
                  {item.headline}
                </p>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500 flex-shrink-0 mt-0.5" />
              </a>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{item.summary}</p>
              <p className="text-[10px] text-slate-500 mt-2 font-mono uppercase tracking-wider">{item.source}</p>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
