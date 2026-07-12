import { IndianRupee, TrendingUp, Moon, Sun } from 'lucide-react';
import { useAnalysisStore } from '../../store/analysisStore';

export function Header() {
  const { theme, toggleTheme, history, reset, status } = useAnalysisStore();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-700 bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <button
            onClick={() => status !== 'analyzing' && reset()}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 rounded bg-brand-500 flex items-center justify-center shadow-sm">
              <IndianRupee className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:flex flex-col items-start leading-none">
              <span className="text-sm font-bold text-slate-50 tracking-tight">Alpha Research</span>
              <span className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-medium">Investment Research Platform</span>
            </div>
          </button>

          {/* Right */}
          <div className="flex items-center gap-4">
            {history.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{history.length} {history.length === 1 ? 'Analysis' : 'Analyses'}</span>
              </div>
            )}
            <div className="h-4 w-px bg-slate-700 hidden sm:block" />
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-700"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
