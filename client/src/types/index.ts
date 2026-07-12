// Client-side types mirroring server Zod schemas. Source of truth is the server.

export type StepStatus = 'pending' | 'running' | 'completed' | 'error' | 'skipped';

export interface AnalysisStep {
  node: string;
  label: string;
  status: StepStatus;
  completedAt?: string;
  durationMs?: number;  // server-measured duration in milliseconds
}

export interface ExecutionStats {
  totalMs: number;          // wall-clock from backend (done.executionTimeMs)
  agentCount: number;       // completed agent count
  totalAgents: number;
  longestAgent: { node: string; label: string; durationMs: number } | null;
  fastestAgent: { node: string; label: string; durationMs: number } | null;
  retryCount: number;
  cached: boolean;
}

// SSE event types

export interface SSENodeCompleteEvent {
  type: 'node_complete';
  node: string;
  label: string;
  durationMs: number | null;  // per-agent wall-clock time from the server
  data: Record<string, unknown>;
  timestamp: string;
}

export interface SSEDoneEvent {
  type: 'done';
  result: AnalysisResult;
  timestamp: string;
  executionTimeMs: number;
}

export interface SSEErrorEvent {
  type: 'node_error';
  message: string;
  code: string;
  timestamp: string;
}

export type SSEEvent = SSENodeCompleteEvent | SSEDoneEvent | SSEErrorEvent;

// Analysis result shapes (mirrors AgentState)

export interface Citation {
  title: string;
  url: string;
  source: string;
  publishedDate: string | null;
  relevance: string;
}

export interface CompanyProfile {
  canonicalName: string;
  ticker: string | null;
  exchange: string | null;
  isin: string | null;
  isPublic: boolean;
  isAmbiguous: boolean;
  isUnresolvable: boolean;
  clarificationNeeded: string | null;
  industry: string;
  sector: string;
  country: string;
  description: string;
  founded: string | null;
  employees: number | null;
  website: string | null;
}

export interface FinancialMetrics {
  totalRevenue: number | null;
  revenueGrowthYoY: number | null;
  grossMargin: number | null;
  operatingMargin: number | null;
  netMargin: number | null;
  ebitdaMargin: number | null;
  earningsGrowthYoY: number | null;
  totalDebt: number | null;
  totalCash: number | null;
  netDebt: number | null;
  debtToEquity: number | null;
  freeCashflow: number | null;
  freeCashflowYield: number | null;
  financialStrengthScore: number;
  financialStrengthRationale: string;
  redFlags: string[];
  citations: Citation[];
}

export interface NewsItem {
  headline: string;
  summary: string;
  sentiment: 'very_positive' | 'positive' | 'neutral' | 'negative' | 'very_negative';
  impact: 'high' | 'medium' | 'low';
  category: string;
  date: string | null;
  url: string;
  source: string;
}

export interface NewsAnalysis {
  newsItems: NewsItem[];
  overallNewsSentiment: string;
  keyThemes: string[];
  majorEvents: string[];
  newsSentimentScore: number;
  citations: Citation[];
}

export interface Competitor {
  name: string;
  ticker: string | null;
  marketShareEstimate: string | null;
  keyStrength: string;
  keyWeakness: string;
  threat: 'high' | 'medium' | 'low';
}

export interface CompetitivePosition {
  competitors: Competitor[];
  totalAddressableMarket: string | null;
  marketPosition: 'leader' | 'challenger' | 'follower' | 'niche';
  moatStrength: 'wide' | 'narrow' | 'none';
  moatSources: string[];
  competitiveRisks: string[];
  competitiveScore: number;
  competitiveRationale: string;
  citations: Citation[];
}

export interface Executive {
  name: string;
  role: string;
  tenure: string | null;
  background: string;
  notableAchievements: string[];
}

export interface ManagementQuality {
  ceo: Executive | null;
  cfo: Executive | null;
  keyExecutives: Executive[];
  insiderOwnership: number | null;
  recentInsiderActivity: string | null;
  boardIndependence: string | null;
  governanceScore: string | null;
  capitalAllocationHistory: string;
  redFlags: string[];
  managementScore: number;
  managementRationale: string;
  citations: Citation[];
}

export interface RiskItem {
  category: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  likelihood: 'high' | 'medium' | 'low';
  mitigatingFactors: string[];
}

export interface RiskAssessment {
  risks: RiskItem[];
  overallRiskLevel: 'very_high' | 'high' | 'medium' | 'low';
  riskScore: number;
  riskRationale: string;
  esgRating: string | null;
  keyRisks: string[];
  citations: Citation[];
}

export interface SentimentAnalysis {
  analystRating: string | null;
  analystPriceTarget: number | null;
  analystCount: number | null;
  institutionalOwnership: number | null;
  shortInterest: number | null;
  socialSentiment: 'very_positive' | 'positive' | 'neutral' | 'negative' | 'very_negative';
  mediaAttention: 'high' | 'medium' | 'low';
  sentimentTrend: 'improving' | 'stable' | 'deteriorating';
  sentimentScore: number;
  sentimentSummary: string;
  citations: Citation[];
}

export interface MacroFactors {
  interestRateEnvironment: string;
  inflationImpact: string;
  gdpOutlook: string;
  sectorTailwinds: string[];
  sectorHeadwinds: string[];
  regulatoryEnvironment: string;
  geopoliticalRisks: string[];
  currencyRisk: string | null;
  macroScore: number;
  macroRationale: string;
  citations: Citation[];
}

export interface ValuationMetrics {
  trailingPE: number | null;
  forwardPE: number | null;
  pegRatio: number | null;
  priceToBook: number | null;
  priceToSales: number | null;
  evToEbitda: number | null;
  evToRevenue: number | null;
  sectorAvgPE: number | null;
  sectorAvgEvEbitda: number | null;
  valuationVsPeers: 'premium' | 'fair' | 'discount';
  premiumDiscountPct: number | null;
  dcfEstimate: string | null;
  impliedUpdownside: string | null;
  valuationScore: number;
  valuationRationale: string;
  citations: Citation[];
}

export interface ConfidenceBreakdownItem {
  score: number;
  weight: number;
  weightedScore: number;
  rationale: string;
}

export interface ConfidenceBreakdown {
  financialHealth: ConfidenceBreakdownItem;
  riskAssessment: ConfidenceBreakdownItem;
  newsSentiment: ConfidenceBreakdownItem;
  valuation: ConfidenceBreakdownItem;
  competition: ConfidenceBreakdownItem;
  management: ConfidenceBreakdownItem;
  marketSentiment: ConfidenceBreakdownItem;
  totalConfidence: number;
}

export type Recommendation = 'STRONG_BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG_SELL';

export interface InvestmentDecision {
  recommendation: Recommendation;
  investmentScore: number;
  confidenceLevel: 'very_high' | 'high' | 'medium' | 'low';
  investmentHorizon: 'short_term' | 'medium_term' | 'long_term';
  riskCategory: 'conservative' | 'moderate' | 'aggressive';
  pros: string[];
  cons: string[];
  keyAssumptions: string[];
  monitoringItems: string[];
  decisionRationale: string;
  rubricScores: {
    growth: number;
    moat: number;
    valuation: number;
    management: number;
    risk: number;
  };
}

export interface FinalReport {
  executiveSummary: string;
  companyOverview: string;
  financialAnalysis: string;
  valuationAnalysis: string;
  competitiveAnalysis: string;
  riskAnalysis: string;
  managementAnalysis: string;
  marketSentimentAnalysis: string;
  macroAnalysis: string;
  investmentScore: number;
  confidenceScore: number;
  confidenceExplanation: string;
  recommendation: Recommendation;
  investmentHorizon: string;
  riskCategory: string;
  pros: string[];
  cons: string[];
  monitoringItems: string[];
  citations: Citation[];
  generatedAt: string;
}

export interface AgentLogEntry {
  agentName: string;
  status: 'started' | 'completed' | 'failed' | 'skipped';
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
}

export interface TimelineEvent {
  timestamp: string;
  agent: string;
  event: string;
  details: string | null;
}

export interface AnalysisResult {
  companyName: string;
  sessionId: string;
  companyProfile: CompanyProfile | null;
  isAmbiguous: boolean;
  isUnresolvable: boolean;
  financialMetrics: FinancialMetrics | null;
  newsAnalysis: NewsAnalysis | null;
  competitivePosition: CompetitivePosition | null;
  managementQuality: ManagementQuality | null;
  riskAssessment: RiskAssessment | null;
  sentimentAnalysis: SentimentAnalysis | null;
  macroFactors: MacroFactors | null;
  valuationMetrics: ValuationMetrics | null;
  evidenceBundle: {
    keyStrengths: string[];
    keyWeaknesses: string[];
    conflictingSignals: string[];
    overallConfidenceScore: number;
    aggregationNotes: string;
    confidenceBreakdown: ConfidenceBreakdown;
  } | null;
  confidenceBreakdown: ConfidenceBreakdown | null;
  investmentDecision: InvestmentDecision | null;
  finalReport: FinalReport | null;
  agentExecutionLog: AgentLogEntry[];
  researchTimeline: TimelineEvent[];
  citations: Citation[];
  executionStartedAt: string;
  cached: boolean;
}
