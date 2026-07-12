

import { z } from 'zod';

// Shared primitives

export const CitationSchema = z.object({
  title: z.string().describe('Title of the source document or page'),
  url: z.string().describe('URL of the source'),
  source: z.string().describe('Source name e.g. Reuters, Yahoo Finance, Wikipedia'),
  publishedDate: z.string().optional().describe('Publication date in ISO format if available'),
  relevance: z.string().describe('One sentence explaining why this source is relevant'),
});
export type Citation = z.infer<typeof CitationSchema>;

// 1. identifyCompany output

export const CompanyProfileSchema = z.object({
  canonicalName: z.string().describe('Official registered company name'),
  ticker: z.string().optional().describe('Stock ticker symbol, null if private company'),
  exchange: z.string().optional().describe('Stock exchange e.g. NASDAQ, NYSE, null if private'),
  isin: z.string().optional().describe('ISIN code if known'),
  isPublic: z.boolean().describe('Whether the company is publicly traded'),
  isAmbiguous: z.boolean().describe('True if the input matches multiple unrelated companies'),
  isUnresolvable: z.boolean().describe('True if the company cannot be identified'),
  clarificationNeeded: z.string().optional().describe('If ambiguous, ask the user this question'),
  industry: z.string().describe('Primary industry e.g. Technology, Healthcare'),
  sector: z.string().describe('Sector e.g. Information Technology, Consumer Discretionary'),
  country: z.string().describe('Country of incorporation'),
  description: z.string().describe('2-3 sentence company overview'),
  founded: z.string().optional().describe('Year the company was founded'),
  employees: z.number().optional().describe('Approximate number of employees'),
  website: z.string().optional().describe('Official company website URL'),
  citations: z.array(CitationSchema).describe('Sources used to identify the company'),
});
export type CompanyProfile = z.infer<typeof CompanyProfileSchema>;

// 2. financialAgent output

export const FinancialMetricsSchema = z.object({
  // Income statement
  totalRevenue: z.number().optional().describe('Total revenue in absolute USD dollars (e.g. 394000000000 for $394B). Never null or zero if data available.'),
  revenueGrowthYoY: z.number().optional().describe('Year-over-year revenue growth as a decimal between -1 and 1 (e.g. 0.08 means 8% growth, -0.05 means -5%). Do NOT use percentage form like 8.'),
  grossMargin: z.number().optional().describe('Gross margin as a decimal between 0 and 1 (e.g. 0.435 means 43.5%). Do NOT use percentage form like 43.5. Omit if unknown.'),
  operatingMargin: z.number().optional().describe('Operating margin as a decimal between 0 and 1 (e.g. 0.30 means 30%). Do NOT use percentage form like 30. Omit if unknown.'),
  netMargin: z.number().optional().describe('Net profit margin as a decimal between 0 and 1 (e.g. 0.25 means 25%). Do NOT use percentage form like 25. Omit if unknown.'),
  ebitdaMargin: z.number().optional().describe('EBITDA margin as a decimal between 0 and 1 (e.g. 0.38 means 38%). Do NOT use percentage form like 38. Omit if unknown.'),
  earningsGrowthYoY: z.number().optional().describe('Year-over-year earnings growth as a decimal between -1 and 1 (e.g. 0.12 means 12%). Omit if unknown.'),

  // Balance sheet
  totalDebt: z.number().optional().describe('Total debt in absolute USD dollars (e.g. 120000000000 for $120B). Omit if unknown, never use 0 as a placeholder.'),
  totalCash: z.number().optional().describe('Total cash in absolute USD dollars (e.g. 50000000000 for $50B). Omit if unknown, never use 0 as a placeholder.'),
  netDebt: z.number().optional().describe('Net debt (totalDebt minus totalCash) in absolute USD. Negative means net cash position. Omit if unknown.'),
  debtToEquity: z.number().optional().describe('Debt-to-equity ratio as a plain number (e.g. 1.75 means 175%). Omit if unknown.'),

  // Cash flow
  freeCashflow: z.number().optional().describe('Free cash flow in absolute USD dollars (e.g. 90000000000 for $90B). Omit if unknown, never use 0 as a placeholder.'),
  freeCashflowYield: z.number().optional().describe('FCF yield as a decimal between 0 and 1 (e.g. 0.035 means 3.5%). Omit if unknown.'),

  // Summary assessment
  financialStrengthScore: z.number().min(0).max(100).describe('0-100 score for overall financial health'),
  financialStrengthRationale: z.string().describe('2-3 sentence explanation of the score'),
  redFlags: z.array(z.string()).describe('List of financial red flags if any, empty array if none'),
  citations: z.array(CitationSchema).describe('Sources for financial data'),
});
export type FinancialMetrics = z.infer<typeof FinancialMetricsSchema>;

// 3. newsAgent output

export const NewsItemSchema = z.object({
  headline: z.string().describe('News headline'),
  summary: z.string().describe('2-3 sentence summary of the news item'),
  sentiment: z.enum(['very_positive', 'positive', 'neutral', 'negative', 'very_negative']).describe('Sentiment of this news item'),
  impact: z.enum(['high', 'medium', 'low']).describe('Potential impact on investment thesis'),
  category: z.enum(['earnings', 'product', 'legal', 'management', 'macro', 'competition', 'partnership', 'general']).describe('News category'),
  date: z.string().optional().describe('Publication date in ISO 8601 format (YYYY-MM-DD) if known, e.g. "2025-06-15". Omit if date is not clearly known — do NOT guess or fabricate a date.'),
  url: z.string().describe('Full URL of the news article'),
  source: z.string().describe('News source name e.g. Reuters, Bloomberg, CNBC'),
});
export type NewsItem = z.infer<typeof NewsItemSchema>;

export const NewsAnalysisSchema = z.object({
  newsItems: z.array(NewsItemSchema).describe('Top 8-10 most relevant recent news items'),
  overallNewsSentiment: z.enum(['very_positive', 'positive', 'neutral', 'negative', 'very_negative']).describe('Overall news sentiment'),
  keyThemes: z.array(z.string()).describe('Top 3-5 recurring themes across news'),
  majorEvents: z.array(z.string()).describe('Major events in last 3 months that could affect investment'),
  newsSentimentScore: z.number().min(0).max(100).describe('0-100 news sentiment score (100=very positive)'),
  citations: z.array(CitationSchema).describe('Sources'),
});
export type NewsAnalysis = z.infer<typeof NewsAnalysisSchema>;

// 4. competitiveAgent output

export const CompetitorSchema = z.object({
  name: z.string().describe('Competitor company name'),
  ticker: z.string().optional().describe('Ticker if public'),
  marketShareEstimate: z.string().optional().describe('Estimated market share e.g. 15-20%'),
  keyStrength: z.string().describe('Primary competitive strength'),
  keyWeakness: z.string().describe('Primary competitive weakness'),
  threat: z.enum(['high', 'medium', 'low']).describe('Competitive threat level to the subject company'),
});

export const CompetitivePositionSchema = z.object({
  competitors: z.array(CompetitorSchema).describe('Top 3-5 direct competitors'),
  totalAddressableMarket: z.string().optional().describe('TAM estimate with source'),
  marketPosition: z.enum(['leader', 'challenger', 'follower', 'niche']).describe('Company market position'),
  moatStrength: z.enum(['wide', 'narrow', 'none']).describe('Competitive moat strength'),
  moatSources: z.array(z.string()).describe('Sources of competitive advantage e.g. network effects, brand'),
  competitiveRisks: z.array(z.string()).describe('Key competitive risks'),
  competitiveScore: z.number().min(0).max(100).describe('0-100 competitive position score'),
  competitiveRationale: z.string().describe('2-3 sentence competitive position summary'),
  citations: z.array(CitationSchema).describe('Sources'),
});
export type CompetitivePosition = z.infer<typeof CompetitivePositionSchema>;

// 5. managementAgent output

const createExecutiveSchema = () => z.object({
  name: z.string().describe('Executive name'),
  role: z.string().describe('Role/title'),
  tenure: z.string().optional().describe('Time in current role'),
  background: z.string().describe('Brief professional background'),
  notableAchievements: z.array(z.string()).describe('Key achievements or decisions'),
});
export const ExecutiveSchema = createExecutiveSchema();

export const ManagementQualitySchema = z.object({
  ceo: createExecutiveSchema().optional().describe('CEO profile'),
  cfo: createExecutiveSchema().optional().describe('CFO profile'),
  keyExecutives: z.array(createExecutiveSchema()).describe('Other notable executives'),
  insiderOwnership: z.number().optional().describe('Insider ownership as a plain percentage number between 0 and 100 (e.g. 3.5 means 3.5%, NOT 0.035). Omit if unknown.'),
  recentInsiderActivity: z.string().optional().describe('Recent insider buying/selling summary'),
  boardIndependence: z.string().optional().describe('Board independence as a human-readable string e.g. "80%" or "8 of 10 directors"'),
  governanceScore: z.string().optional().describe('Governance rating if available e.g. "AAA" or "72/100"'),
  capitalAllocationHistory: z.string().describe('Track record of capital allocation decisions'),
  redFlags: z.array(z.string()).describe('Management red flags if any, empty array if none'),
  managementScore: z.number().min(0).max(100).describe('0-100 management quality score'),
  managementRationale: z.string().describe('2-3 sentence management assessment'),
  citations: z.array(CitationSchema).describe('Sources'),
});
export type ManagementQuality = z.infer<typeof ManagementQualitySchema>;

// 6. riskAgent output

export const RiskItemSchema = z.object({
  category: z.enum(['business', 'regulatory', 'financial', 'operational', 'macro', 'competitive', 'esg', 'geopolitical']).describe('Risk category'),
  description: z.string().describe('Detailed risk description'),
  severity: z.enum(['critical', 'high', 'medium', 'low']).describe('Risk severity'),
  likelihood: z.enum(['high', 'medium', 'low']).describe('Likelihood of this risk materializing'),
  mitigatingFactors: z.array(z.string()).describe('Factors that reduce this risk'),
});

export const RiskAssessmentSchema = z.object({
  risks: z.array(RiskItemSchema).describe('Top 5-8 identified risks'),
  overallRiskLevel: z.enum(['very_high', 'high', 'medium', 'low']).describe('Overall risk assessment'),
  riskScore: z.number().min(0).max(100).describe('0-100 risk score (100 = very low risk / favorable)'),
  riskRationale: z.string().describe('2-3 sentence risk summary'),
  esgRating: z.string().optional().describe('ESG rating if available'),
  keyRisks: z.array(z.string()).describe('Top 3 risks in brief'),
  citations: z.array(CitationSchema).describe('Sources'),
});
export type RiskAssessment = z.infer<typeof RiskAssessmentSchema>;

// 7. sentimentAgent output

export const SentimentAnalysisSchema = z.object({
  analystRating: z.string().optional().describe('Consensus analyst rating e.g. "Buy", "Hold", "Sell", "Outperform"'),
  analystPriceTarget: z.number().optional().describe('Average analyst 12-month price target in USD (e.g. 220.50). Omit if unknown.'),
  analystCount: z.number().optional().describe('Number of analysts covering the stock (e.g. 42). Omit if unknown.'),
  institutionalOwnership: z.number().optional().describe('Percentage of shares held by institutions as a plain number between 0 and 100 (e.g. 67.3 means 67.3%, NOT 0.673). Omit if unknown.'),
  shortInterest: z.number().optional().describe('Short interest as percentage of float as a plain number between 0 and 100 (e.g. 2.5 means 2.5%, NOT 0.025). Omit if unknown.'),
  socialSentiment: z.enum(['very_positive', 'positive', 'neutral', 'negative', 'very_negative']).describe('Social media/retail sentiment'),
  mediaAttention: z.enum(['high', 'medium', 'low']).describe('Level of media coverage'),
  sentimentTrend: z.enum(['improving', 'stable', 'deteriorating']).describe('Trend direction of sentiment over last 3 months'),
  sentimentScore: z.number().min(0).max(100).describe('0-100 overall sentiment score (100 = very positive)'),
  sentimentSummary: z.string().describe('2-3 sentence sentiment overview'),
  citations: z.array(CitationSchema).describe('Sources'),
});
export type SentimentAnalysis = z.infer<typeof SentimentAnalysisSchema>;

// 8. macroAgent output

export const MacroFactorsSchema = z.object({
  interestRateEnvironment: z.string().describe('Current interest rate environment and impact on company'),
  inflationImpact: z.string().describe('How inflation affects the company'),
  gdpOutlook: z.string().describe('GDP growth outlook and sector impact'),
  sectorTailwinds: z.array(z.string()).describe('Macroeconomic tailwinds for this sector'),
  sectorHeadwinds: z.array(z.string()).describe('Macroeconomic headwinds for this sector'),
  regulatoryEnvironment: z.string().describe('Regulatory environment and upcoming changes'),
  geopoliticalRisks: z.array(z.string()).describe('Relevant geopolitical risks'),
  currencyRisk: z.string().optional().describe('FX exposure and currency risk if significant'),
  macroScore: z.number().min(0).max(100).describe('0-100 macro favorability score (100 = very favorable)'),
  macroRationale: z.string().describe('2-3 sentence macro context summary'),
  citations: z.array(CitationSchema).describe('Sources'),
});
export type MacroFactors = z.infer<typeof MacroFactorsSchema>;

// 9. valuationAgent output

export const ValuationMetricsSchema = z.object({
  // Current multiples
  trailingPE: z.number().optional().describe('Trailing P/E ratio'),
  forwardPE: z.number().optional().describe('Forward P/E ratio'),
  pegRatio: z.number().optional().describe('PEG ratio (P/E divided by growth rate)'),
  priceToBook: z.number().optional().describe('Price-to-book ratio'),
  priceToSales: z.number().optional().describe('Price-to-sales ratio'),
  evToEbitda: z.number().optional().describe('EV/EBITDA multiple'),
  evToRevenue: z.number().optional().describe('EV/Revenue multiple'),

  // Peer comparison
  sectorAvgPE: z.number().optional().describe('Sector average P/E ratio'),
  sectorAvgEvEbitda: z.number().optional().describe('Sector average EV/EBITDA'),
  valuationVsPeers: z.enum(['premium', 'fair', 'discount']).describe('How company trades vs peers'),
  premiumDiscountPct: z.number().optional().describe('Premium or discount vs peer group as percentage'),

  // DCF estimate
  dcfEstimate: z.string().optional().describe('Rough DCF estimate or intrinsic value range if computable'),
  impliedUpdownside: z.string().optional().describe('Implied upside/downside from current price'),

  // Assessment
  valuationScore: z.number().min(0).max(100).describe('0-100 valuation attractiveness score (100 = very attractive)'),
  valuationRationale: z.string().describe('2-3 sentence valuation summary'),
  citations: z.array(CitationSchema).describe('Sources'),
});
export type ValuationMetrics = z.infer<typeof ValuationMetricsSchema>;

// 10. evidenceAggregator output

export const ConfidenceBreakdownSchema = z.object({
  financialHealth: z.object({
    score: z.number().min(0).max(100),
    weight: z.number(),
    weightedScore: z.number(),
    rationale: z.string(),
  }),
  riskAssessment: z.object({
    score: z.number().min(0).max(100),
    weight: z.number(),
    weightedScore: z.number(),
    rationale: z.string(),
  }),
  newsSentiment: z.object({
    score: z.number().min(0).max(100),
    weight: z.number(),
    weightedScore: z.number(),
    rationale: z.string(),
  }),
  valuation: z.object({
    score: z.number().min(0).max(100),
    weight: z.number(),
    weightedScore: z.number(),
    rationale: z.string(),
  }),
  competition: z.object({
    score: z.number().min(0).max(100),
    weight: z.number(),
    weightedScore: z.number(),
    rationale: z.string(),
  }),
  management: z.object({
    score: z.number().min(0).max(100),
    weight: z.number(),
    weightedScore: z.number(),
    rationale: z.string(),
  }),
  marketSentiment: z.object({
    score: z.number().min(0).max(100),
    weight: z.number(),
    weightedScore: z.number(),
    rationale: z.string(),
  }),
  totalConfidence: z.number().min(0).max(100).describe('Weighted sum — the final confidence score'),
});
export type ConfidenceBreakdown = z.infer<typeof ConfidenceBreakdownSchema>;

// LLM-facing schema — does NOT include confidenceBreakdown (computed deterministically)
// Avoids asking the LLM to reproduce a complex nested numeric structure
export const EvidenceBundleLLMSchema = z.object({
  keyStrengths: z.array(z.string()).describe('Top 5 investment strengths identified across all research'),
  keyWeaknesses: z.array(z.string()).describe('Top 5 investment weaknesses or concerns'),
  conflictingSignals: z.array(z.string()).describe('Areas where different agents found conflicting evidence'),
  overallConfidenceScore: z.number().min(0).max(100).describe('Final weighted confidence score 0-100 — use the provided computed score'),
  aggregationNotes: z.string().describe('Notes on data quality and any gaps in research'),
});

// Full schema for state type inference (includes the computed confidenceBreakdown)
export const EvidenceBundleSchema = EvidenceBundleLLMSchema.extend({
  confidenceBreakdown: ConfidenceBreakdownSchema,
});
export type EvidenceBundle = z.infer<typeof EvidenceBundleSchema>;

// 11. decisionAgent output

export const InvestmentDecisionSchema = z.object({
  recommendation: z.enum(['STRONG_BUY', 'BUY', 'HOLD', 'SELL', 'STRONG_SELL']).describe('Investment recommendation'),
  investmentScore: z.number().min(0).max(100).describe('Overall investment score 0-100'),
  confidenceLevel: z.enum(['very_high', 'high', 'medium', 'low']).describe('Confidence in this recommendation'),

  investmentHorizon: z.enum(['short_term', 'medium_term', 'long_term']).describe('Suggested investment horizon'),
  riskCategory: z.enum(['conservative', 'moderate', 'aggressive']).describe('Risk category this investment suits'),

  pros: z.array(z.string()).min(3).max(7).describe('3-7 specific reasons supporting investment'),
  cons: z.array(z.string()).min(2).max(5).describe('2-5 specific concerns or risks'),
  keyAssumptions: z.array(z.string()).describe('Key assumptions the recommendation depends on'),
  monitoringItems: z.array(z.string()).describe('Future events/metrics to monitor that could change the thesis'),

  decisionRationale: z.string().describe('3-5 sentence comprehensive rationale for the recommendation'),
  rubricScores: z.object({
    growth: z.number().min(0).max(10).describe('Growth score 0-10'),
    moat: z.number().min(0).max(10).describe('Competitive moat score 0-10'),
    valuation: z.number().min(0).max(10).describe('Valuation attractiveness score 0-10'),
    management: z.number().min(0).max(10).describe('Management quality score 0-10'),
    risk: z.number().min(0).max(10).describe('Risk assessment score 0-10 (10=very low risk)'),
  }),
});
export type InvestmentDecision = z.infer<typeof InvestmentDecisionSchema>;

// 12. critiqueAgent output

export const CritiqueResultSchema = z.object({
  passedCritique: z.boolean().describe('True if the decision is well-supported; false if issues found'),
  issues: z.array(z.object({
    claim: z.string().describe('The unsupported or questionable claim in the decision'),
    issue: z.string().describe('Why this claim is not well-supported by the research'),
    suggestion: z.string().describe('How the decision should be adjusted'),
  })).describe('List of specific issues found; empty if passedCritique is true'),
  critiqueNotes: z.string().describe('Overall critique commentary'),
  feedbackForDecisionAgent: z.string().optional().describe('Specific feedback to pass back to decisionAgent on retry'),
});
export type CritiqueResult = z.infer<typeof CritiqueResultSchema>;

// 13. finalReportAgent output — the human-readable structured report

export const FinalReportSchema = z.object({
  executiveSummary: z.string().describe('2-3 paragraph executive summary of the investment case'),
  companyOverview: z.string().describe('Company background, business model, and revenue segments'),
  financialAnalysis: z.string().describe('Detailed financial analysis covering revenue, margins, cash flow, debt'),
  valuationAnalysis: z.string().describe('Valuation analysis with peer comparison and intrinsic value estimate'),
  competitiveAnalysis: z.string().describe('Competitive landscape, moat, and market positioning'),
  riskAnalysis: z.string().describe('Comprehensive risk analysis'),
  managementAnalysis: z.string().describe('Management quality and governance assessment'),
  marketSentimentAnalysis: z.string().describe('Market sentiment and analyst opinions'),
  macroAnalysis: z.string().describe('Macroeconomic factors and sector outlook'),
  investmentScore: z.number().min(0).max(100).describe('Final investment attractiveness score'),
  confidenceScore: z.number().min(0).max(100).describe('Confidence in the recommendation'),
  confidenceExplanation: z.string().describe('How the confidence score was computed'),
  recommendation: z.enum(['STRONG_BUY', 'BUY', 'HOLD', 'SELL', 'STRONG_SELL']).describe('Final recommendation'),
  investmentHorizon: z.string().describe('Suggested investment horizon with rationale'),
  riskCategory: z.string().describe('Risk category this investment suits'),
  pros: z.array(z.string()).describe('Top reasons to invest'),
  cons: z.array(z.string()).describe('Top concerns and risks'),
  monitoringItems: z.array(z.string()).describe('Future events/metrics to watch'),
  citations: z.array(CitationSchema).describe('All cited sources'),
  generatedAt: z.string().describe('ISO timestamp of report generation'),
});
export type FinalReport = z.infer<typeof FinalReportSchema>;
