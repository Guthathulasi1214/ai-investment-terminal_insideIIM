

import { useEffect } from 'react';
import { useAnalysisStore } from './store/analysisStore';
import { Header } from './components/layout/Header';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';

export default function App() {
  const { status, theme } = useAnalysisStore();

  // Apply dark mode class on mount
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const showDashboard = status !== 'idle';

  return (
    <div className="min-h-screen bg-slate-900">
      <div className="relative z-10">
        <Header />
        {showDashboard ? <DashboardPage /> : <LandingPage />}
      </div>
    </div>
  );
}
