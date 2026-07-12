import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { RiskAssessment } from '../../types';

interface RiskPanelProps { assessment: RiskAssessment }

const SEVERITY_CONFIG = {
  critical: { cls: 'bg-danger-500/10 text-danger-500 border-danger-500/30', label: 'CRITICAL' },
  high:     { cls: 'bg-danger-400/10 text-danger-400 border-danger-400/30', label: 'HIGH' },
  medium:   { cls: 'bg-warning-500/10 text-warning-400 border-warning-500/30', label: 'MEDIUM' },
  low:      { cls: 'bg-brand-500/10 text-brand-500 border-brand-500/30', label: 'LOW' },
};

const RISK_LEVEL_COLOR = {
  very_high: 'text-danger-500 bg-danger-500/10 border-danger-500/30',
  high:      'text-danger-400 bg-danger-400/10 border-danger-400/30',
  medium:    'text-warning-400 bg-warning-500/10 border-warning-500/30',
  low:       'text-brand-500 bg-brand-500/10 border-brand-500/30',
};

export function RiskPanel({ assessment }: RiskPanelProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Risk Assessment</h3>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${RISK_LEVEL_COLOR[assessment.overallRiskLevel]}`}>
            {assessment.overallRiskLevel.replace('_', ' ')} RISK
          </span>
          <span className="text-xs font-mono font-bold text-slate-400 border border-slate-700 bg-slate-800 px-2 py-0.5 rounded">
            {assessment.riskScore}/100
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {assessment.risks.map((risk, i) => {
          const s = SEVERITY_CONFIG[risk.severity];
          return (
            <div key={i} className="p-3.5 rounded border border-slate-700 bg-slate-900/50">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold border tracking-wider ${s.cls}`}>{s.label}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 uppercase tracking-wider font-semibold border border-slate-700">
                  {risk.category}
                </span>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider font-medium ml-auto">
                  LIKELIHOOD: {risk.likelihood}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed mb-2.5">{risk.description}</p>
              {risk.mitigatingFactors.length > 0 && (
                <div className="flex flex-col gap-1.5 mt-2 pt-2 border-t border-slate-800">
                  {risk.mitigatingFactors.map((f, j) => (
                    <div key={j} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-500 mt-0.5 flex-shrink-0" />
                      <span className="text-[11px] text-slate-400">{f}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {assessment.esgRating && (
        <div className="mt-4 flex justify-between items-center p-3 rounded bg-slate-800 border border-slate-700">
          <span className="text-xs text-slate-400 uppercase tracking-wide font-medium">ESG Rating</span>
          <span className="text-sm text-slate-100 font-bold">{assessment.esgRating}</span>
        </div>
      )}
    </motion.div>
  );
}
