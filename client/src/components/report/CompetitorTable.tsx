import { motion } from 'framer-motion';
import { Shield, Target, Globe } from 'lucide-react';
import type { CompetitivePosition } from '../../types';

interface CompetitorTableProps {
  position: CompetitivePosition;
}

const THREAT_CONFIG = {
  high:   { label: 'HIGH',   className: 'text-danger-500 bg-danger-500/10 border-danger-500/30' },
  medium: { label: 'MEDIUM', className: 'text-warning-400 bg-warning-500/10 border-warning-500/30' },
  low:    { label: 'LOW',    className: 'text-brand-500 bg-brand-500/10 border-brand-500/30' },
};

const MOAT_CONFIG = {
  wide:   { className: 'text-brand-500 bg-brand-500/10 border-brand-500/30', label: 'Wide Moat' },
  narrow: { className: 'text-warning-400 bg-warning-500/10 border-warning-500/30', label: 'Narrow Moat' },
  none:   { className: 'text-danger-500 bg-danger-500/10 border-danger-500/30', label: 'No Moat' },
};

export function CompetitorTable({ position }: CompetitorTableProps) {
  const moat = MOAT_CONFIG[position.moatStrength];
  const positionColors = {
    leader: 'text-brand-500',
    challenger: 'text-teal-400',
    follower: 'text-warning-400',
    niche: 'text-slate-400',
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Competitive Positioning</h3>
        </div>
        <span className="text-xs font-mono font-bold text-slate-400 border border-slate-700 bg-slate-800 px-2 py-0.5 rounded">
          {position.competitiveScore}/100
        </span>
      </div>

      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-1.5 text-xs">
          <Target className="w-3.5 h-3.5 text-teal-400" />
          <span className="text-slate-500 uppercase tracking-wide">Position:</span>
          <span className={`font-bold capitalize ${positionColors[position.marketPosition]}`}>{position.marketPosition}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <Shield className="w-3.5 h-3.5 text-slate-400" />
          <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold border ${moat.className}`}>{moat.label}</span>
        </div>
      </div>

      {position.moatSources.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {position.moatSources.map((source, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-medium">
              {source}
            </span>
          ))}
        </div>
      )}

      {position.competitors.length > 0 && (
        <div className="overflow-x-auto rounded border border-slate-700">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="py-2 px-3 font-semibold text-slate-400 uppercase tracking-wide">Competitor</th>
                <th className="py-2 px-3 font-semibold text-slate-400 uppercase tracking-wide">Strength</th>
                <th className="py-2 px-3 font-semibold text-slate-400 uppercase tracking-wide">Weakness</th>
                <th className="py-2 px-3 font-semibold text-slate-400 uppercase tracking-wide">Threat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {position.competitors.map((comp, i) => {
                const threat = THREAT_CONFIG[comp.threat];
                return (
                  <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 px-3 font-medium text-slate-200">
                      {comp.name}
                      {comp.ticker && <span className="block mt-0.5 text-[10px] text-slate-500 font-mono">{comp.ticker}</span>}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 leading-relaxed max-w-[140px]">{comp.keyStrength}</td>
                    <td className="py-2.5 px-3 text-slate-400 leading-relaxed max-w-[140px]">{comp.keyWeakness}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] border font-bold tracking-wider inline-block ${threat.className}`}>
                        {threat.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {position.totalAddressableMarket && (
        <div className="mt-4 p-3 bg-slate-900 border border-slate-700 rounded text-xs text-slate-300 font-mono">
          <span className="text-slate-500 uppercase mr-2 tracking-wide font-sans text-[10px]">TAM</span>
          {position.totalAddressableMarket}
        </div>
      )}
    </motion.div>
  );
}
