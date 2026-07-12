import { motion } from 'framer-motion';
import { Globe, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';
import type { MacroFactors } from '../../types';

interface MacroPanelProps {
  macro: MacroFactors;
}

export function MacroPanel({ macro }: MacroPanelProps) {
  const scoreColor =
    macro.macroScore >= 65 ? 'text-brand-400 border-brand-500/30 bg-brand-500/10' :
    macro.macroScore >= 45 ? 'text-warning-400 border-warning-500/30 bg-warning-500/10' :
    'text-danger-400 border-danger-500/30 bg-danger-500/10';

  const macroLabel =
    macro.macroScore >= 65 ? 'FAVORABLE' : macro.macroScore >= 45 ? 'NEUTRAL' : 'CHALLENGING';

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Macro Environment</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border tracking-wider ${scoreColor}`}>{macroLabel}</span>
          <span className="text-xs font-mono font-bold text-slate-400 border border-slate-700 bg-slate-800 px-2 py-0.5 rounded">
            {macro.macroScore}/100
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed mb-5 font-mono p-3 bg-slate-900 border border-slate-700 rounded">
        <span className="text-slate-500 mr-2">SYS&gt;</span>{macro.macroRationale}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        <div className="bg-slate-800 border border-slate-700 rounded p-3">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Interest Rates</p>
          <p className="text-xs text-slate-300 leading-relaxed">{macro.interestRateEnvironment}</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded p-3">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Inflation Impact</p>
          <p className="text-xs text-slate-300 leading-relaxed">{macro.inflationImpact}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
        {macro.sectorTailwinds.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingUp className="w-3.5 h-3.5 text-brand-500" />
              <p className="text-[10px] font-bold text-brand-500 uppercase tracking-widest">Sector Tailwinds</p>
            </div>
            <ul className="space-y-1.5 border-l-2 border-brand-500/30 pl-2">
              {macro.sectorTailwinds.slice(0, 4).map((tw, i) => (
                <li key={i} className="text-[11px] text-slate-300 leading-relaxed">{tw}</li>
              ))}
            </ul>
          </div>
        )}
        {macro.sectorHeadwinds.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingDown className="w-3.5 h-3.5 text-danger-500" />
              <p className="text-[10px] font-bold text-danger-500 uppercase tracking-widest">Sector Headwinds</p>
            </div>
            <ul className="space-y-1.5 border-l-2 border-danger-500/30 pl-2">
              {macro.sectorHeadwinds.slice(0, 4).map((hw, i) => (
                <li key={i} className="text-[11px] text-slate-300 leading-relaxed">{hw}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="space-y-3 pt-4 border-t border-slate-700">
        <div className="bg-slate-900 border border-slate-700/50 rounded p-3">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Regulatory Landscape</p>
          <p className="text-xs text-slate-400 leading-relaxed">{macro.regulatoryEnvironment}</p>
        </div>
        {macro.geopoliticalRisks && macro.geopoliticalRisks.length > 0 && (
          <div className="bg-slate-900 border border-slate-700/50 rounded p-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <AlertCircle className="w-3 h-3 text-warning-400" />
              <p className="text-[10px] font-bold text-warning-400 uppercase tracking-widest">Geopolitical Risks</p>
            </div>
            <ul className="space-y-1">
              {macro.geopoliticalRisks.slice(0, 3).map((risk, i) => (
                <li key={i} className="text-xs text-slate-400 flex items-start gap-1.5">
                  <span className="text-warning-500 text-[10px] mt-0.5">•</span>
                  {risk}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </motion.div>
  );
}
