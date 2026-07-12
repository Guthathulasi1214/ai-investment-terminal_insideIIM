

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAnalysisStore } from '../../store/analysisStore';

export function ErrorBanner() {
  const { error, reset } = useAnalysisStore();
  if (!error) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card border-red-500/30 p-5 max-w-2xl mx-auto"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-red-500/10">
          <AlertTriangle className="w-5 h-5 text-red-400" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-red-400">Analysis Failed</h3>
          <p className="text-sm text-gray-400 mt-1 leading-relaxed">{error}</p>
          <p className="text-xs text-gray-500 mt-2">
            Common causes: API keys not configured, company not found, or network error.
          </p>
        </div>
        <button
          onClick={reset}
          className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-100 transition-colors px-3 py-1.5 rounded-lg hover:bg-surface-700"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      </div>
    </motion.div>
  );
}
