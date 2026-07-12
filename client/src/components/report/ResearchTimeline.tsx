import { motion } from 'framer-motion';
import { Clock, Check, AlertCircle, Loader2 } from 'lucide-react';
import type { TimelineEvent } from '../../types';

interface ResearchTimelineProps {
  events: TimelineEvent[];
}

export function ResearchTimeline({ events }: ResearchTimelineProps) {
  if (!events || events.length === 0) return null;

  const sorted = [...events].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-5">
        <Clock className="w-4 h-4 text-slate-400" />
        <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">System Log</h3>
        <span className="ml-auto text-[10px] text-slate-500 font-mono border border-slate-700 bg-slate-800 px-2 py-0.5 rounded uppercase tracking-widest">{events.length} EVENTS</span>
      </div>

      <div className="relative max-h-64 overflow-y-auto pr-2 custom-scrollbar">
        <div className="absolute left-3.5 top-2 bottom-2 w-px bg-slate-700/50" />
        <div className="space-y-3 pl-8">
          {sorted.map((event, i) => {
            const isFailed = event.event.toLowerCase().includes('fail');
            const isComplete = event.event.toLowerCase().includes('complete') || event.event.includes('✓');

            return (
              <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="relative">
                <div className={`absolute -left-[22px] top-0.5 w-4 h-4 rounded-full border flex items-center justify-center bg-slate-900
                  ${isFailed ? 'border-danger-500/50' : isComplete ? 'border-brand-500/50' : 'border-teal-500/50'}`}
                >
                  {isFailed ? <AlertCircle className="w-2.5 h-2.5 text-danger-500" /> :
                   isComplete ? <Check className="w-2.5 h-2.5 text-brand-500" /> :
                   <Loader2 className="w-2.5 h-2.5 text-teal-400 animate-spin" />}
                </div>

                <div className="bg-slate-800/30 border border-slate-700/50 p-2 rounded">
                  <div className="flex items-baseline gap-2">
                    <p className="text-xs font-semibold text-slate-200">{event.event}</p>
                    <span className="text-[10px] text-slate-500 font-mono ml-auto flex-shrink-0">
                      {new Date(event.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mt-0.5">[{event.agent}]</p>
                  {event.details && (
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-mono">&gt; {event.details}</p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
