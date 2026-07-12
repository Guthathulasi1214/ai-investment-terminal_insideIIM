import { Annotation } from '@langchain/langgraph';
import type {
  CompanyProfile, FinancialMetrics, NewsAnalysis, CompetitivePosition,
  ManagementQuality, RiskAssessment, SentimentAnalysis, MacroFactors,
  ValuationMetrics, EvidenceBundle, InvestmentDecision, CritiqueResult,
  FinalReport, Citation, ConfidenceBreakdown,
} from '../schemas/agentOutputs.js';

export interface AgentLogEntry {
  agentName: string;
  status: 'started' | 'completed' | 'failed' | 'skipped';
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
  tokensUsed: number | null;
  errorMessage: string | null;
}

export interface TimelineEvent {
  timestamp: string;
  agent: string;
  event: string;
  details: string | null;
}

export interface TokenUsage {
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
}

export interface AgentError {
  message: string;
  code: string;
  timestamp: string;
  recoverable: boolean;
}

export const AgentStateAnnotation = Annotation.Root({
  companyName: Annotation<string>({ reducer: (_x, y) => y, default: () => '' }),
  sessionId:   Annotation<string>({ reducer: (_x, y) => y, default: () => '' }),

  companyProfile:  Annotation<CompanyProfile | null>({ reducer: (_x, y) => y, default: () => null }),
  isAmbiguous:     Annotation<boolean>({ reducer: (_x, y) => y, default: () => false }),
  isUnresolvable:  Annotation<boolean>({ reducer: (_x, y) => y, default: () => false }),

  // Parallel research — each field is written by exactly one agent so last-write-wins is safe
  financialMetrics:    Annotation<FinancialMetrics | null>({    reducer: (_x, y) => y, default: () => null }),
  newsAnalysis:        Annotation<NewsAnalysis | null>({        reducer: (_x, y) => y, default: () => null }),
  competitivePosition: Annotation<CompetitivePosition | null>({ reducer: (_x, y) => y, default: () => null }),
  managementQuality:   Annotation<ManagementQuality | null>({   reducer: (_x, y) => y, default: () => null }),
  riskAssessment:      Annotation<RiskAssessment | null>({      reducer: (_x, y) => y, default: () => null }),
  sentimentAnalysis:   Annotation<SentimentAnalysis | null>({   reducer: (_x, y) => y, default: () => null }),
  macroFactors:        Annotation<MacroFactors | null>({        reducer: (_x, y) => y, default: () => null }),
  valuationMetrics:    Annotation<ValuationMetrics | null>({    reducer: (_x, y) => y, default: () => null }),

  evidenceBundle:     Annotation<EvidenceBundle | null>({     reducer: (_x, y) => y, default: () => null }),
  confidenceBreakdown: Annotation<ConfidenceBreakdown | null>({ reducer: (_x, y) => y, default: () => null }),
  investmentDecision:  Annotation<InvestmentDecision | null>({  reducer: (_x, y) => y, default: () => null }),
  critiqueResult:      Annotation<CritiqueResult | null>({      reducer: (_x, y) => y, default: () => null }),
  finalReport:         Annotation<FinalReport | null>({         reducer: (_x, y) => y, default: () => null }),

  retryCount: Annotation<number>({ reducer: (_x, y) => y, default: () => 0 }),

  // Append reducers prevent INVALID_CONCURRENT_GRAPH_UPDATE when parallel agents write simultaneously
  agentExecutionLog: Annotation<AgentLogEntry[]>({
    reducer: (existing, incoming) => [...(existing ?? []), ...(incoming ?? [])],
    default: () => [],
  }),
  researchTimeline: Annotation<TimelineEvent[]>({
    reducer: (existing, incoming) => [...(existing ?? []), ...(incoming ?? [])],
    default: () => [],
  }),
  citations: Annotation<Citation[]>({
    reducer: (existing, incoming) => {
      // Deduplicate by URL
      const seen = new Set((existing ?? []).map((c) => c.url));
      return [...(existing ?? []), ...(incoming ?? []).filter((c) => !seen.has(c.url))];
    },
    default: () => [],
  }),

  errors: Annotation<Record<string, AgentError>>({
    reducer: (existing, incoming) => ({ ...(existing ?? {}), ...(incoming ?? {}) }),
    default: () => ({}),
  }),

  tokenUsage: Annotation<TokenUsage>({
    reducer: (existing, incoming) => ({
      totalPromptTokens: (existing?.totalPromptTokens ?? 0) + (incoming?.totalPromptTokens ?? 0),
      totalCompletionTokens: (existing?.totalCompletionTokens ?? 0) + (incoming?.totalCompletionTokens ?? 0),
      totalTokens: (existing?.totalTokens ?? 0) + (incoming?.totalTokens ?? 0),
    }),
    default: () => ({ totalPromptTokens: 0, totalCompletionTokens: 0, totalTokens: 0 }),
  }),

  executionStartedAt: Annotation<string>({ reducer: (_x, y) => y, default: () => new Date().toISOString() }),
  cached:             Annotation<boolean>({ reducer: (_x, y) => y, default: () => false }),
  critiqueFeedback:   Annotation<string | null>({ reducer: (_x, y) => y, default: () => null }),
});

export type AgentState = typeof AgentStateAnnotation.State;
