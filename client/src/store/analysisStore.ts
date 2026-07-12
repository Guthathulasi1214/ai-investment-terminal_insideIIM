

import { create } from 'zustand';
import type { AnalysisResult, AnalysisStep, ExecutionStats } from '../types';
import { NODE_STEPS } from './nodeSteps';

export type AppStatus = 'idle' | 'analyzing' | 'complete' | 'error' | 'clarification_needed';

interface AnalysisStore {
  // State
  status: AppStatus;
  companyName: string;
  steps: AnalysisStep[];
  result: AnalysisResult | null;
  error: string | null;
  theme: 'dark' | 'light';
  history: Array<{ companyName: string; result: AnalysisResult; timestamp: string }>;
  executionStats: ExecutionStats | null;

  // Actions
  startAnalysis: (companyName: string) => void;
  markStepRunning: (node: string) => void;
  markStepComplete: (node: string, durationMs?: number | null) => void;
  markStepError: (node: string) => void;
  setResult: (result: AnalysisResult, executionTimeMs?: number) => void;
  setError: (error: string) => void;
  reset: () => void;
  toggleTheme: () => void;
}

export const useAnalysisStore = create<AnalysisStore>((set, get) => ({
  status: 'idle',
  companyName: '',
  steps: NODE_STEPS.map((s) => ({ ...s, status: 'pending' as const })),
  result: null,
  error: null,
  theme: 'dark',
  history: [],
  executionStats: null,

  startAnalysis: (companyName) =>
    set({
      status: 'analyzing',
      companyName,
      steps: NODE_STEPS.map((s) => ({ ...s, status: 'pending' as const })),
      result: null,
      error: null,
      executionStats: null,
    }),

  markStepRunning: (node) =>
    set((state) => {
      // No-op if stream already finished — prevents any stale callback from reopening a spinner
      if (state.status === 'complete' || state.status === 'error') return {};
      return {
        steps: state.steps.map((s) =>
          s.node === node ? { ...s, status: 'running' } : s
        ),
      };
    }),

  markStepComplete: (node, durationMs) =>
    set((state) => ({
      steps: state.steps.map((s) =>
        s.node === node
          ? {
              ...s,
              status: 'completed',
              completedAt: new Date().toISOString(),
              ...(durationMs != null ? { durationMs } : {}),
            }
          : s
      ),
    })),

  markStepError: (node) =>
    set((state) => ({
      steps: state.steps.map((s) =>
        s.node === node ? { ...s, status: 'error' } : s
      ),
    })),

  setResult: (result, executionTimeMs) =>
    set((state) => {
      const newHistory = [
        { companyName: state.companyName, result, timestamp: new Date().toISOString() },
        ...state.history.slice(0, 9),
      ];

      // Mark ALL steps that haven't explicitly completed/errored as completed.
      // This prevents any lingering "running" spinner after the stream closes.
      const completedSteps = state.steps.map((s) =>
        s.status === 'running' || s.status === 'pending'
          ? { ...s, status: 'completed' as const, completedAt: new Date().toISOString() }
          : s
      );

      // Build execution stats from completed steps
      const timedSteps = completedSteps.filter((s) => s.durationMs != null && s.durationMs > 0);
      const agentCount = completedSteps.filter((s) => s.status === 'completed').length;

      const longestStep = timedSteps.reduce<AnalysisStep | null>(
        (best, s) => (!best || (s.durationMs! > best.durationMs!)) ? s : best,
        null
      );
      const fastestStep = timedSteps.reduce<AnalysisStep | null>(
        (best, s) => (!best || (s.durationMs! < best.durationMs!)) ? s : best,
        null
      );

      const executionStats: ExecutionStats = {
        totalMs: executionTimeMs ?? 0,
        agentCount,
        totalAgents: state.steps.length,
        longestAgent: longestStep
          ? { node: longestStep.node, label: longestStep.label, durationMs: longestStep.durationMs! }
          : null,
        fastestAgent: fastestStep
          ? { node: fastestStep.node, label: fastestStep.label, durationMs: fastestStep.durationMs! }
          : null,
        retryCount: (result as any).retryCount ?? 0,
        cached: result.cached ?? false,
      };

      return {
        status: result.isAmbiguous || result.isUnresolvable ? 'clarification_needed' : 'complete',
        result,
        history: newHistory,
        steps: completedSteps,
        executionStats,
      };
    }),

  setError: (error) =>
    set((state) => ({
      status: 'error',
      error,
      steps: state.steps.map((s) =>
        s.status === 'running' ? { ...s, status: 'error' as const } : s
      ),
    })),

  reset: () =>
    set({
      status: 'idle',
      companyName: '',
      steps: NODE_STEPS.map((s) => ({ ...s, status: 'pending' as const })),
      result: null,
      error: null,
      executionStats: null,
    }),

  toggleTheme: () =>
    set((state) => {
      const newTheme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', newTheme === 'dark');
      return { theme: newTheme };
    }),
}));
