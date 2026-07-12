import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, FileText, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import type { FinalReport } from '../../types';

interface SectionProps {
  title: string;
  content: string;
  initialOpen?: boolean;
}

function ReportSection({ title, content, initialOpen = false }: SectionProps) {
  const [open, setOpen] = useState(initialOpen);

  return (
    <div className="border-b border-slate-700 last:border-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-3.5 px-2 text-left hover:bg-slate-800/50 transition-colors group rounded my-1"
      >
        <span className="text-sm font-bold text-slate-300 group-hover:text-slate-100 uppercase tracking-wide">{title}</span>
        <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pb-5 px-3 pt-2 text-xs text-slate-300 leading-relaxed prose prose-invert max-w-none prose-sm prose-p:text-slate-300 prose-headings:text-slate-100 prose-strong:text-slate-200 font-mono">
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface FullReportAccordionProps {
  report: FinalReport;
}

export function FullReportAccordion({ report }: FullReportAccordionProps) {
  const sections = [
    { title: 'Executive Summary', content: report.executiveSummary },
    { title: 'Company Overview & Model', content: report.companyOverview },
    { title: 'Financial Analysis', content: report.financialAnalysis },
    { title: 'Valuation Analysis', content: report.valuationAnalysis },
    { title: 'Competitive Analysis', content: report.competitiveAnalysis },
    { title: 'Risk Analysis', content: report.riskAnalysis },
    { title: 'Management Quality', content: report.managementAnalysis },
    { title: 'Market Sentiment', content: report.marketSentimentAnalysis },
    { title: 'Macroeconomic Factors', content: report.macroAnalysis },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="terminal-card p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="w-4 h-4 text-slate-400" />
        <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide">Analyst Report Dossier</h3>
        <span className="ml-auto text-[10px] text-slate-500 font-mono uppercase tracking-widest border border-slate-700 bg-slate-800 px-2 py-0.5 rounded">
          {new Date(report.generatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      </div>

      <div className="border border-slate-700 rounded bg-slate-900 overflow-hidden">
        {sections.map((section, index) => (
          <ReportSection
            key={section.title}
            title={section.title}
            content={section.content}
            initialOpen={index === 0}
          />
        ))}
      </div>

      {report.citations.length > 0 && (
        <div className="mt-5 pt-4 border-t border-slate-700">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Sources & Citations</p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
            {report.citations.slice(0, 20).map((citation, i) => (
              <a
                key={i}
                href={citation.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2 text-xs text-slate-400 hover:text-teal-400 transition-colors group"
              >
                <span className="text-slate-600 font-mono mt-0.5 flex-shrink-0">[{i + 1}]</span>
                <span className="group-hover:underline truncate">{citation.title}</span>
                <ExternalLink className="w-3 h-3 flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
