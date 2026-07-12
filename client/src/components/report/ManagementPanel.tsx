import { motion } from 'framer-motion';
import { Users, AlertTriangle, Shield, TrendingUp } from 'lucide-react';
import type { ManagementQuality } from '../../types';
import { formatOwnershipPct } from '../../utils/formatters';

interface ManagementPanelProps {
  management: ManagementQuality;
}

function ScoreBar({ score }: { score: number }) {
  const colorClass = score >= 70 ? 'bg-brand-500' : score >= 50 ? 'bg-warning-500' : 'bg-danger-500';
  return (
    <div className="flex flex-col gap-1 w-full mt-2">
      <div className="flex justify-between items-end mb-1">
        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Management Score</span>
        <span className="text-lg font-bold text-slate-50 tabular-nums leading-none">{score}<span className="text-xs text-slate-500">/100</span></span>
      </div>
      <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-700/50">
        <motion.div
          className={`h-full ${colorClass}`}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

function ExecutiveCard({
  exec,
}: {
  exec: { name: string; role: string; tenure?: string | null; background: string; notableAchievements: string[] } | null;
}) {
  if (!exec) return null;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded p-3 sm:p-4">
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="text-sm font-bold text-slate-100">{exec.name}</p>
          <p className="text-[10px] text-teal-400 font-mono uppercase tracking-wider">{exec.role}</p>
        </div>
        {exec.tenure && (
          <span className="text-[10px] text-slate-400 font-mono border border-slate-600 bg-slate-700/50 px-1.5 py-0.5 rounded">{exec.tenure}</span>
        )}
      </div>
      <p className="text-xs text-slate-400 leading-relaxed mb-3">{exec.background}</p>
      {exec.notableAchievements.length > 0 && (
        <ul className="space-y-1.5">
          {exec.notableAchievements.slice(0, 2).map((a, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-brand-500 flex-shrink-0 mt-0.5" />
              <span className="text-xs text-slate-300 leading-snug">{a}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ManagementPanel({ management }: ManagementPanelProps) {
  const insiderFormatted = formatOwnershipPct(management.insiderOwnership);

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4">
        <Users className="w-4 h-4 text-slate-400" />
        <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Management & Governance</h3>
      </div>

      <div className="mb-6">
        <ScoreBar score={management.managementScore} />
      </div>

      <p className="text-xs text-slate-400 leading-relaxed mb-5 font-mono p-3 bg-slate-900 border border-slate-700 rounded">
        <span className="text-slate-500 mr-2">SYS&gt;</span>{management.managementRationale}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        <ExecutiveCard exec={management.ceo} />
        <ExecutiveCard exec={management.cfo} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
        {insiderFormatted !== '—' && (
          <div className="bg-slate-800 border border-slate-700 rounded p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Insider Ownership</p>
            <p className="text-sm font-bold text-slate-100 font-mono">{insiderFormatted}</p>
          </div>
        )}
        {management.boardIndependence && (
          <div className="bg-slate-800 border border-slate-700 rounded p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Board Independence</p>
            <p className="text-sm font-bold text-slate-100 uppercase tracking-wide">{management.boardIndependence}</p>
          </div>
        )}
        {management.governanceScore && (
          <div className="bg-slate-800 border border-slate-700 rounded p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Shield className="w-3 h-3 text-teal-400" />
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Gov Score</p>
            </div>
            <p className="text-sm font-bold text-slate-100 font-mono">{management.governanceScore}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        {management.recentInsiderActivity && (
          <div className="bg-slate-800 border border-slate-700 rounded p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Insider Activity</p>
            <p className="text-xs text-slate-300 leading-relaxed">{management.recentInsiderActivity}</p>
          </div>
        )}
        <div className="bg-slate-800 border border-slate-700 rounded p-3">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Capital Allocation</p>
          <p className="text-xs text-slate-300 leading-relaxed">{management.capitalAllocationHistory}</p>
        </div>
      </div>

      {management.redFlags.length > 0 && (
        <div className="space-y-1.5 pt-4 border-t border-slate-700">
          <div className="flex items-center gap-1.5 mb-2">
            <AlertTriangle className="w-3.5 h-3.5 text-danger-500" />
            <p className="text-[10px] font-bold text-danger-500 uppercase tracking-widest">Governance Flags</p>
          </div>
          {management.redFlags.map((flag, i) => (
            <div key={i} className="flex items-start gap-2 bg-danger-500/10 border border-danger-500/20 rounded p-2">
              <span className="text-danger-500 text-[10px] mt-0.5">⚠</span>
              <p className="text-[11px] font-medium text-danger-400">{flag}</p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
