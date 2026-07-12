import { motion, AnimatePresence } from 'framer-motion';
import {
  Check, Loader2, AlertCircle, Clock, Cpu, LineChart,
  Newspaper, Users, AlertTriangle, MessageSquare, Globe, BarChart3, CheckCircle2,
} from 'lucide-react';
import { useAnalysisStore } from '../../store/analysisStore';
import type { AnalysisStep } from '../../types';

const PARALLEL_NODES = [
  'financialAgent', 'newsAgent', 'competitiveAgent', 'managementAgent',
  'riskAgent', 'sentimentAgent', 'macroAgent', 'valuationAgent',
];

const STATUS_MESSAGES: Record<string, string> = {
  identifyCompany:    'Resolving ticker and company profile...',
  supervisor:         'Coordinating parallel research agents...',
  financialAgent:     'Fetching financial statements and margins...',
  newsAgent:          'Searching recent news and press releases...',
  competitiveAgent:   'Analyzing competitive landscape and market share...',
  managementAgent:    'Evaluating leadership team and governance...',
  riskAgent:          'Assessing business and regulatory risks...',
  sentimentAgent:     'Measuring analyst ratings and market sentiment...',
  macroAgent:         'Reviewing macroeconomic and sector trends...',
  valuationAgent:     'Computing valuation multiples and DCF...',
  evidenceAggregator: 'Aggregating findings across all agents...',
  decisionAgent:      'Generating investment recommendation...',
  critiqueAgent:      'Validating reasoning and checking consistency...',
  finalReportAgent:   'Compiling final investment report...',
};

const AGENT_ICONS: Record<string, typeof Cpu> = {
  financialAgent:   BarChart3,
  newsAgent:        Newspaper,
  competitiveAgent: Globe,
  managementAgent:  Users,
  riskAgent:        AlertTriangle,
  sentimentAgent:   MessageSquare,
  macroAgent:       LineChart,
  valuationAgent:   LineChart,
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function StepIcon({ status, isComplete }: { status: AnalysisStep['status']; isComplete: boolean }) {
  // Force completed icon once the analysis is done — prevents any stale spinner
  const effective = isComplete && status === 'running' ? 'completed' : status;
  if (effective === 'completed') return <Check className="w-3.5 h-3.5 text-brand-500" />;
  if (effective === 'running')   return <Loader2 className="w-3.5 h-3.5 text-teal-500 animate-spin" />;
  if (effective === 'error')     return <AlertCircle className="w-3.5 h-3.5 text-danger-500" />;
  return <Clock className="w-3.5 h-3.5 text-slate-600" />;
}

function StepRow({ step, isComplete }: { step: AnalysisStep; isComplete: boolean }) {
  const colors: Record<string, string> = {
    completed: 'text-brand-500',
    running:   'text-teal-400',
    error:     'text-danger-500',
    pending:   'text-slate-500',
    skipped:   'text-slate-600',
  };

  // Force effective status to completed once the analysis finishes
  const effectiveStatus = isComplete && step.status === 'running' ? 'completed' : step.status;

  return (
    <div className="flex items-center gap-3 py-1.5 border-b border-slate-800 last:border-0">
      <div className="w-4 flex justify-center flex-shrink-0">
        <StepIcon status={effectiveStatus} isComplete={isComplete} />
      </div>
      <div className="flex-1 min-w-0">
        <span className={`text-xs font-medium ${colors[effectiveStatus]}`}>{step.label}</span>
        {effectiveStatus === 'running' && STATUS_MESSAGES[step.node] && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="text-[10px] text-slate-400 mt-0.5 truncate font-mono"
          >
            &gt; {STATUS_MESSAGES[step.node]}
          </motion.p>
        )}
      </div>
      {/* Duration badge */}
      {step.durationMs != null && step.durationMs > 0 && (
        <span className="text-[10px] font-mono text-slate-500 flex-shrink-0 tabular-nums">
          {formatDuration(step.durationMs)}
        </span>
      )}
    </div>
  );
}

export function StepTracker() {
  const { steps, status, executionStats } = useAnalysisStore();

  const linearSteps   = steps.filter((s) => !PARALLEL_NODES.includes(s.node));
  const parallelSteps = steps.filter((s) => PARALLEL_NODES.includes(s.node));

  const completedCount = steps.filter((s) => s.status === 'completed').length;
  const progress = Math.round((completedCount / steps.length) * 100);

  const isComplete   = status === 'complete';
  const runningStep  = steps.find((s) => s.status === 'running');
  // Only show the live message when actively analyzing and there is a running step
  const liveMessage  = !isComplete && runningStep ? STATUS_MESSAGES[runningStep.node] ?? null : null;


  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="terminal-card w-full max-w-2xl mx-auto overflow-hidden">

      {/* Completion banner */}
      <AnimatePresence>
        {isComplete && executionStats && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-brand-500/10 border-b border-brand-500/30 px-5 py-3 flex items-center gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-brand-500 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-brand-400">Analysis Complete</p>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {executionStats.totalMs > 0
                  ? `Completed in ${(executionStats.totalMs / 1000).toFixed(1)}s`
                  : `${executionStats.agentCount}/${executionStats.totalAgents} agents completed`}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-xl font-bold text-slate-50 tabular-nums leading-none">
                {executionStats.agentCount}
                <span className="text-xs text-slate-500">/{executionStats.totalAgents}</span>
              </p>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest">agents</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-5">
        {/* Header */}
        <div className="mb-5 pb-4 border-b border-slate-700">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h2 className="text-xs font-bold text-slate-100 uppercase tracking-wide">System Status</h2>
              <AnimatePresence mode="wait">
                {liveMessage && !isComplete ? (
                  <motion.p
                    key={liveMessage}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-[10px] text-teal-400 mt-1 font-mono flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-pulse" />
                    {liveMessage}
                  </motion.p>
                ) : (
                  <p className="text-[10px] text-slate-500 mt-1 font-mono uppercase tracking-wider">
                    {isComplete ? 'DONE' : 'IDLE'}
                  </p>
                )}
              </AnimatePresence>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-2xl font-bold text-slate-50 tabular-nums leading-none">{progress}%</span>
              <span className="text-[10px] text-slate-500 mt-1 font-mono">{completedCount}/{steps.length}</span>
            </div>
          </div>
          <div className="h-1 bg-slate-900 rounded overflow-hidden border border-slate-700/50">
            <motion.div
              className={`h-full ${isComplete ? 'bg-brand-500' : 'bg-teal-500'}`}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-0">
          {steps.slice(0, 1).map((s) => <StepRow key={s.node} step={s} isComplete={isComplete} />)}

          {/* Parallel group */}
          <div className="ml-2 pl-4 border-l border-slate-700 my-2 py-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
              Parallel Workers
            </p>
            <div className="grid grid-cols-2 gap-x-4">
              <AnimatePresence>
                {parallelSteps.map((s, i) => {
                  const AgentIcon = AGENT_ICONS[s.node] ?? Cpu;
                  const effectiveStatus = isComplete && s.status === 'running' ? 'completed' : s.status;
                  const colors: Record<string, string> = {
                    completed: 'text-brand-500',
                    running:   'text-teal-400',
                    error:     'text-danger-500',
                    pending:   'text-slate-600',
                    skipped:   'text-slate-700',
                  };
                  return (
                    <motion.div
                      key={s.node}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="flex items-center gap-2 py-1.5"
                    >
                      <div className="w-3.5 flex justify-center flex-shrink-0">
                        {effectiveStatus === 'running'
                          ? <Loader2 className="w-3 h-3 text-teal-500 animate-spin" />
                          : effectiveStatus === 'completed'
                          ? <Check className="w-3 h-3 text-brand-500" />
                          : <AgentIcon className={`w-3 h-3 flex-shrink-0 ${colors[effectiveStatus]}`} />}
                      </div>
                      <span className={`text-[11px] font-medium truncate ${colors[effectiveStatus]}`}>
                        {s.label}
                      </span>
                      {s.durationMs != null && s.durationMs > 0 && (
                        <span className="text-[10px] font-mono text-slate-500 ml-auto flex-shrink-0 tabular-nums">
                          {formatDuration(s.durationMs)}
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>

          {linearSteps.slice(1).map((s) => <StepRow key={s.node} step={s} isComplete={isComplete} />)}
        </div>
      </div>
    </motion.div>
  );
}
