// Confidence rubric weights — must sum to 1.0
export const CONFIDENCE_WEIGHTS = {
  financialHealth:  0.30,  // revenue growth, margins, cash flow, debt
  riskAssessment:   0.20,  // business, regulatory, macro risks
  newsSentiment:    0.15,  // latest news tone and impact
  valuation:        0.15,  // P/E, EV/EBITDA, peer comparison
  competition:      0.10,  // moat, market share
  management:       0.05,  // leadership, governance
  marketSentiment:  0.05,  // analyst ratings, social
} as const;

export const RETRY_CONFIG = {
  maxCritiqueRetries: 1,    // one retry loop through decisionAgent
  maxLLMParseRetries: 2,
  agentTimeoutMs: 30_000,
};

export const SSE_EVENTS = {
  NODE_START:    'node_start',
  NODE_COMPLETE: 'node_complete',
  NODE_ERROR:    'node_error',
  DONE:          'done',
  HEARTBEAT:     'heartbeat',
} as const;

export const NODE_LABELS: Record<string, string> = {
  identifyCompany:    'Identifying Company',
  supervisor:         'Coordinating Research Agents',
  financialAgent:     'Analyzing Financials',
  newsAgent:          'Retrieving Latest News',
  competitiveAgent:   'Analyzing Competition',
  managementAgent:    'Evaluating Management',
  riskAgent:          'Assessing Risks',
  sentimentAgent:     'Measuring Market Sentiment',
  macroAgent:         'Analyzing Macroeconomics',
  valuationAgent:     'Computing Valuation',
  evidenceAggregator: 'Aggregating Evidence',
  decisionAgent:      'Generating Investment Decision',
  critiqueAgent:      'Self-Critique & Validation',
  finalReportAgent:   'Compiling Final Report',
};

export const YAHOO_MODULES = [
  'financialData',
  'defaultKeyStatistics',
  'summaryDetail',
  'earnings',
  'earningsTrend',
  'price',
] as const;
