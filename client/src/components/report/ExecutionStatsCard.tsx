import { motion } from 'framer-motion';
import { Timer, Cpu, RefreshCw, Database } from 'lucide-react';
import { useAnalysisStore } from '../../store/analysisStore';

function StatCell({
  icon: Icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: typeof Timer;
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 p-3 bg-slate-900 border border-slate-700/50 rounded min-w-0">
      <div className="flex items-center gap-1.5">
        <Icon className={`w-3.5 h-3.5 ${accent ? 'text-brand-500' : 'text-slate-400'}`} />
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</span>
      </div>
      <span className={`text-lg font-bold tabular-nums leading-none ${accent ? 'text-brand-400' : 'text-slate-100'}`}>
        {value}
      </span>
      {sub && <span className="text-[10px] text-slate-500 truncate">{sub}</span>}
    </div>
  );
}

export function ExecutionStatsCard() {
  const { executionStats, status } = useAnalysisStore();

  if (status !== 'complete' || !executionStats) return null;

  const totalSec = executionStats.totalMs > 0
    ? `${(executionStats.totalMs / 1000).toFixed(1)}s`
    : '—';

  const agents = `${executionStats.agentCount}/${executionStats.totalAgents}`;

  const longest = executionStats.longestAgent
    ? `${(executionStats.longestAgent.durationMs / 1000).toFixed(1)}s`
    : '—';

  const fastest = executionStats.fastestAgent
    ? `${(executionStats.fastestAgent.durationMs / 1000).toFixed(1)}s`
    : '—';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="terminal-card p-4 sm:p-5"
    >
      <div className="flex items-center gap-2 mb-4">
        <Timer className="w-4 h-4 text-slate-400" />
        <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wide">Execution Statistics</h3>
        {executionStats.cached && (
          <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded border border-teal-500/30 bg-teal-500/10 text-teal-400 uppercase tracking-wider">
            Cached
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCell
          icon={Timer}
          label="Total Time"
          value={totalSec}
          accent
        />
        <StatCell
          icon={Cpu}
          label="Agents"
          value={agents}
          sub="completed"
        />
        <StatCell
          icon={RefreshCw}
          label="Retries"
          value={String(executionStats.retryCount)}
          sub="critique loops"
        />
        <StatCell
          icon={Database}
          label="Cache"
          value={executionStats.cached ? 'Hit' : 'Miss'}
          sub={executionStats.cached ? 'From cache' : 'Fresh run'}
        />
      </div>

      {(executionStats.longestAgent || executionStats.fastestAgent) && (
        <div className="grid grid-cols-2 gap-3 mt-3">
          {executionStats.longestAgent && (
            <div className="p-3 bg-slate-900 border border-slate-700/50 rounded">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Longest Agent
              </p>
              <p className="text-sm font-bold text-slate-100 tabular-nums">{longest}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{executionStats.longestAgent.label}</p>
            </div>
          )}
          {executionStats.fastestAgent && (
            <div className="p-3 bg-slate-900 border border-slate-700/50 rounded">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Fastest Agent
              </p>
              <p className="text-sm font-bold text-slate-100 tabular-nums">{fastest}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{executionStats.fastestAgent.label}</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
