import { useState, type FormEvent } from 'react';
import { Search, X, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAnalyzeStream } from '../../hooks/useAnalyzeStream';
import { useAnalysisStore } from '../../store/analysisStore';

const EXAMPLES = ['Apple', 'Nvidia', 'Tesla', 'Microsoft', 'Amazon'];

export function SearchForm() {
  const [input, setInput] = useState('');
  const { status } = useAnalysisStore();
  const { startStream, cancelStream } = useAnalyzeStream();
  const isAnalyzing = status === 'analyzing';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || isAnalyzing) return;
    startStream(q);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full mx-auto">
      <form onSubmit={submit} className="relative">
        <div className="relative group flex items-center">
          <div className="absolute left-4 flex items-center justify-center">
            <Search className="w-4 h-4 text-slate-500 group-focus-within:text-brand-500 transition-colors" />
          </div>

          <input
            id="company-search-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter ticker or company name (e.g., AAPL, Microsoft)"
            disabled={isAnalyzing}
            className="w-full pl-11 pr-32 py-4 bg-slate-800 border border-slate-700 rounded-lg
                       text-slate-100 placeholder-slate-500 text-sm font-medium shadow-input
                       focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500
                       disabled:opacity-60 disabled:cursor-not-allowed transition-all"
          />

          <div className="absolute right-3 flex items-center gap-2">
            {input && !isAnalyzing && (
              <button
                type="button"
                onClick={() => setInput('')}
                className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-700 rounded transition-colors"
                title="Clear"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {isAnalyzing ? (
              <button
                type="button"
                onClick={cancelStream}
                className="px-4 py-2 bg-danger-500 hover:bg-danger-600 text-white rounded text-xs font-semibold transition-colors flex items-center gap-2 shadow-sm"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Cancel
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded text-xs font-semibold transition-colors shadow-sm tracking-wide uppercase"
              >
                Analyze
              </button>
            )}
          </div>
        </div>
      </form>

      {!isAnalyzing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mt-4 flex items-center gap-3 justify-center sm:justify-start"
        >
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Examples:</span>
          <div className="flex gap-2 flex-wrap">
            {EXAMPLES.map((company) => (
              <button
                key={company}
                onClick={() => { setInput(company); startStream(company); }}
                className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700 font-mono"
              >
                {company}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
