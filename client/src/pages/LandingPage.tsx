import { motion } from 'framer-motion';
import { BarChart3, Globe, LineChart, Building2, BriefcaseBusiness, Activity } from 'lucide-react';
import { SearchForm } from '../components/search/SearchForm';

const FEATURES = [
  { icon: Building2,        label: 'Fundamental Analysis',    desc: 'Deep dive into financial statements and margins.' },
  { icon: Globe,            label: 'Market Intelligence',     desc: 'Real-time news and competitive landscape scanning.' },
  { icon: LineChart,        label: 'Valuation Models',        desc: 'Multiples and intrinsic value estimations.' },
  { icon: BriefcaseBusiness,label: 'Management Quality',      desc: 'Governance, insider activity, and leadership review.' },
  { icon: Activity,         label: 'Risk Assessment',         desc: 'Systematic risk factor and regulatory evaluation.' },
  { icon: BarChart3,        label: 'Institutional Synthesis', desc: 'Weighted scoring and confidence breakdown.' },
];

export function LandingPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)] px-4 py-16 bg-slate-900">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center mb-12 max-w-4xl"
      >
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-slate-50 leading-tight tracking-tight text-balance mb-6">
          Institutional-Grade <br />
          Investment Research
        </h1>

        <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto font-medium">
          Comprehensive fundamental analysis, market intelligence, and valuation modeling, aggregated into actionable investment reports.
        </p>
      </motion.div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="w-full max-w-3xl mb-16"
      >
        <SearchForm />
      </motion.div>

      {/* Feature grid */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl w-full"
      >
        {FEATURES.map(({ icon: Icon, label, desc }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.05 }}
            className="terminal-card p-5 flex flex-col items-start gap-3"
          >
            <div className="p-2 rounded bg-slate-800 border border-slate-700">
              <Icon className="w-5 h-5 text-brand-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-100 leading-snug">{label}</p>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{desc}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
