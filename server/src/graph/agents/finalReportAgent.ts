import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { FinalReportSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { CONFIDENCE_WEIGHTS } from '../../config/constants.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError, formatNumber } from './agentHelpers.js';

export async function finalReportAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'finalReportAgent';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const decision = state.investmentDecision!;
    const bundle = state.evidenceBundle!;
    const breakdown = state.confidenceBreakdown!;

    const allCitations = state.citations ?? [];

    const confidenceExplanation = `The confidence score of ${breakdown.totalConfidence}/100 was computed as a weighted average:
- Financial Health (${(CONFIDENCE_WEIGHTS.financialHealth * 100).toFixed(0)}% weight): ${breakdown.financialHealth.score}/100 → contributes ${breakdown.financialHealth.weightedScore.toFixed(1)} pts
- Risk Assessment (${(CONFIDENCE_WEIGHTS.riskAssessment * 100).toFixed(0)}% weight): ${breakdown.riskAssessment.score}/100 → contributes ${breakdown.riskAssessment.weightedScore.toFixed(1)} pts
- News Sentiment (${(CONFIDENCE_WEIGHTS.newsSentiment * 100).toFixed(0)}% weight): ${breakdown.newsSentiment.score}/100 → contributes ${breakdown.newsSentiment.weightedScore.toFixed(1)} pts
- Valuation (${(CONFIDENCE_WEIGHTS.valuation * 100).toFixed(0)}% weight): ${breakdown.valuation.score}/100 → contributes ${breakdown.valuation.weightedScore.toFixed(1)} pts
- Competition (${(CONFIDENCE_WEIGHTS.competition * 100).toFixed(0)}% weight): ${breakdown.competition.score}/100 → contributes ${breakdown.competition.weightedScore.toFixed(1)} pts
- Management (${(CONFIDENCE_WEIGHTS.management * 100).toFixed(0)}% weight): ${breakdown.management.score}/100 → contributes ${breakdown.management.weightedScore.toFixed(1)} pts
- Market Sentiment (${(CONFIDENCE_WEIGHTS.marketSentiment * 100).toFixed(0)}% weight): ${breakdown.marketSentiment.score}/100 → contributes ${breakdown.marketSentiment.weightedScore.toFixed(1)} pts`;

    const fullContext = `
COMPANY: ${profile.canonicalName} (${profile.ticker ?? 'private'}) — ${profile.industry}
RECOMMENDATION: ${decision.recommendation}
INVESTMENT SCORE: ${decision.investmentScore}/100
CONFIDENCE SCORE: ${breakdown.totalConfidence}/100

FINANCIAL DATA:
- Revenue: ${formatNumber(state.financialMetrics?.totalRevenue ?? null)}
- Revenue Growth: ${state.financialMetrics?.revenueGrowthYoY != null ? `${(state.financialMetrics.revenueGrowthYoY * 100).toFixed(1)}%` : 'N/A'}
- Gross Margin: ${state.financialMetrics?.grossMargin != null ? `${(state.financialMetrics.grossMargin * 100).toFixed(1)}%` : 'N/A'}
- Operating Margin: ${state.financialMetrics?.operatingMargin != null ? `${(state.financialMetrics.operatingMargin * 100).toFixed(1)}%` : 'N/A'}
- Net Margin: ${state.financialMetrics?.netMargin != null ? `${(state.financialMetrics.netMargin * 100).toFixed(1)}%` : 'N/A'}
- Free Cash Flow: ${formatNumber(state.financialMetrics?.freeCashflow ?? null)}
- Total Debt: ${formatNumber(state.financialMetrics?.totalDebt ?? null)}
- Financial Health Score: ${state.financialMetrics?.financialStrengthScore ?? 'N/A'}/100
- Red Flags: ${state.financialMetrics?.redFlags?.join(', ') || 'None'}

VALUATION:
- Trailing P/E: ${state.valuationMetrics?.trailingPE ?? 'N/A'}
- Forward P/E: ${state.valuationMetrics?.forwardPE ?? 'N/A'}
- EV/EBITDA: ${state.valuationMetrics?.evToEbitda ?? 'N/A'}
- vs Peers: ${state.valuationMetrics?.valuationVsPeers ?? 'N/A'} (${state.valuationMetrics?.premiumDiscountPct != null ? `${state.valuationMetrics.premiumDiscountPct > 0 ? '+' : ''}${state.valuationMetrics.premiumDiscountPct}%` : 'N/A'})
- DCF Estimate: ${state.valuationMetrics?.dcfEstimate ?? 'N/A'}

COMPETITION:
- Market Position: ${state.competitivePosition?.marketPosition ?? 'N/A'}
- Moat: ${state.competitivePosition?.moatStrength ?? 'N/A'}
- Sources: ${state.competitivePosition?.moatSources?.join(', ') || 'N/A'}
- Top Competitors: ${state.competitivePosition?.competitors?.slice(0, 3).map((c) => c.name).join(', ') || 'N/A'}

RISK:
- Level: ${state.riskAssessment?.overallRiskLevel ?? 'N/A'}
- Key Risks: ${state.riskAssessment?.keyRisks?.join('; ') || 'N/A'}
- ESG: ${state.riskAssessment?.esgRating ?? 'N/A'}

MANAGEMENT:
- CEO: ${state.managementQuality?.ceo?.name ?? 'N/A'} (${state.managementQuality?.ceo?.tenure ?? 'N/A'} tenure)
- Score: ${state.managementQuality?.managementScore ?? 'N/A'}/100
- Red flags: ${state.managementQuality?.redFlags?.join(', ') || 'None'}

SENTIMENT:
- Analyst Rating: ${state.sentimentAnalysis?.analystRating ?? 'N/A'}
- Price Target: ${state.sentimentAnalysis?.analystPriceTarget ?? 'N/A'}
- Social Sentiment: ${state.sentimentAnalysis?.socialSentiment ?? 'N/A'}
- Trend: ${state.sentimentAnalysis?.sentimentTrend ?? 'N/A'}

MACRO:
- ${state.macroFactors?.macroRationale ?? 'N/A'}
- Tailwinds: ${state.macroFactors?.sectorTailwinds?.join('; ') || 'N/A'}
- Headwinds: ${state.macroFactors?.sectorHeadwinds?.join('; ') || 'N/A'}

KEY STRENGTHS: ${bundle.keyStrengths.join(' | ')}
KEY WEAKNESSES: ${bundle.keyWeaknesses.join(' | ')}

DECISION RATIONALE: ${decision.decisionRationale}
PROS: ${decision.pros.join(' | ')}
CONS: ${decision.cons.join(' | ')}
MONITORING ITEMS: ${decision.monitoringItems.join(' | ')}
KEY ASSUMPTIONS: ${decision.keyAssumptions.join(' | ')}
`.trim();

    const model = llmProvider.getStructuredModel(FinalReportSchema, { temperature: 0.1 });

    const result = await model.invoke([
      new SystemMessage(`You are a senior equity research analyst at a top investment bank. Write a professional investment research report for ${profile.canonicalName}.

Report requirements:
- executiveSummary: 2-3 paragraphs with the most important takeaways; write as if for a CIO.
- companyOverview: Business model, revenue streams, competitive positioning overview.
- financialAnalysis: Discuss revenue trends, margin profile, cash generation, and debt levels with specific numbers.
- valuationAnalysis: Discuss multiples vs peers and whether current price represents good value.
- competitiveAnalysis: Discuss moat, competitive threats, market position.
- riskAnalysis: Cover the main risks clearly and the mitigating factors.
- managementAnalysis: Evaluate leadership quality and capital allocation track record.
- marketSentimentAnalysis: Summarize analyst and market sentiment.
- macroAnalysis: Discuss sector tailwinds/headwinds and broader economic context.
- Write in professional, direct investment research style. Use specific numbers and evidence.
- citations: Include all relevant sources.
- generatedAt: Use current ISO timestamp.`),
      new HumanMessage(`${fullContext}

CONFIDENCE BREAKDOWN:
${confidenceExplanation}

CITATIONS AVAILABLE:
${allCitations.slice(0, 20).map((c) => `- ${c.title} (${c.source}): ${c.url}`).join('\n')}`),
    ]);

    // Override fields from state to ensure the report is consistent with what was actually computed
    const finalResult = {
      ...result,
      investmentScore: decision.investmentScore,
      confidenceScore: breakdown.totalConfidence,
      confidenceExplanation,
      recommendation: decision.recommendation,
      pros: decision.pros,
      cons: decision.cons,
      monitoringItems: decision.monitoringItems,
      citations: allCitations.slice(0, 30),
      generatedAt: new Date().toISOString(),
    };

    const completedAt = new Date().toISOString();
    return {
      finalReport: finalResult,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Final report generated ✓', `${decision.recommendation} with ${breakdown.totalConfidence}/100 confidence`)],
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
