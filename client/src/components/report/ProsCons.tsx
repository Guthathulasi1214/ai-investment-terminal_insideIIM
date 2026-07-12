import { motion } from 'framer-motion';
import { Check, X, Eye } from 'lucide-react';

interface ProsConsProps {
  pros: string[];
  cons: string[];
  monitoringItems: string[];
  keyAssumptions?: string[];
}

export function ProsCons({ pros, cons, monitoringItems }: ProsConsProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="terminal-card p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-700">
          <Check className="w-4 h-4 text-brand-500" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Investment Thesis Positives</h3>
        </div>
        <ul className="space-y-2">
          {pros.map((pro, i) => (
            <li key={i} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
              <span className="mt-1 w-1 h-1 rounded-sm bg-brand-500 flex-shrink-0" />
              {pro}
            </li>
          ))}
        </ul>
      </div>

      <div className="terminal-card p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-700">
          <X className="w-4 h-4 text-danger-500" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Key Risks & Concerns</h3>
        </div>
        <ul className="space-y-2">
          {cons.map((con, i) => (
            <li key={i} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
              <span className="mt-1 w-1 h-1 rounded-sm bg-danger-500 flex-shrink-0" />
              {con}
            </li>
          ))}
        </ul>
      </div>

      {monitoringItems.length > 0 && (
        <div className="terminal-card p-4 sm:p-5 md:col-span-2">
          <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-700">
            <Eye className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Forward Monitoring Items</h3>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {monitoringItems.map((item, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs text-slate-300 bg-slate-800/50 border border-slate-700/50 rounded p-2.5">
                <span className="text-[10px] text-teal-400 font-bold bg-teal-500/10 px-1.5 py-0.5 rounded border border-teal-500/20">{String(i + 1).padStart(2, '0')}</span>
                <span className="leading-relaxed">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
