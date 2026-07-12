import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { InvestmentDecisionSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function decisionAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'decisionAgent';
  const isRetry = state.retryCount > 0;
  logger.info({ agentName, isRetry, retryCount: state.retryCount }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const bundle = state.evidenceBundle!;

    // On retry, inject critique feedback so the LLM can address specific issues
    const retryContext = isRetry && state.critiqueFeedback
      ? `\n\nCRITIQUE FEEDBACK (address these issues in your revised decision):\n${state.critiqueFeedback}`
      : '';

    const rubricContext = `
RUBRIC SCORES (0-10 scale, use these to determine recommendation):
- Growth:      Based on revenue growth ${state.financialMetrics?.revenueGrowthYoY != null ? `(${(state.financialMetrics.revenueGrowthYoY * 100).toFixed(1)}% YoY)` : '(data unavailable)'} and earnings trend
- Moat:        Based on competitive position (moat: ${state.competitivePosition?.moatStrength ?? 'unknown'})
- Valuation:   Based on valuation score ${state.valuationMetrics?.valuationScore ?? 'N/A'}/100 vs peers
- Management:  Based on management score ${state.managementQuality?.managementScore ?? 'N/A'}/100
- Risk:        Based on risk score ${state.riskAssessment?.riskScore ?? 'N/A'}/100 (10=very low risk)

RECOMMENDATION GUIDE:
- STRONG_BUY: investmentScore 80-100, high confidence, clear growth + moat + reasonable valuation
- BUY:        investmentScore 65-79, good fundamentals, favorable risk/reward
- HOLD:       investmentScore 45-64, mixed signals, wait for better entry or more clarity
- SELL:       investmentScore 25-44, deteriorating fundamentals or poor risk/reward
- STRONG_SELL: investmentScore 0-24, serious concerns, recommend exit
`.trim();

    const evidenceContext = `
EVIDENCE SUMMARY:
Confidence Score: ${bundle.overallConfidenceScore}/100

KEY STRENGTHS:
${bundle.keyStrengths.map((s, i) => `${i + 1}. ${s}`).join('\n')}

KEY WEAKNESSES:
${bundle.keyWeaknesses.map((w, i) => `${i + 1}. ${w}`).join('\n')}

CONFLICTING SIGNALS:
${bundle.conflictingSignals.length > 0 ? bundle.conflictingSignals.join('\n') : 'None identified'}

DATA GAPS:
${bundle.aggregationNotes}
`.trim();

    const model = llmProvider.getStructuredModel(InvestmentDecisionSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a senior portfolio manager making an investment decision on ${profile.canonicalName}.

${rubricContext}

Instructions:
- Score each rubric dimension (0-10) based on the evidence.
- investmentScore = weighted combination of rubric scores.
- Choose recommendation based on score guide above.
- pros: 3-7 specific, evidence-backed investment positives (not generic statements).
- cons: 2-5 specific concerns from the research.
- keyAssumptions: what must be true for this recommendation to be correct.
- monitoringItems: specific metrics/events to watch over next 6-12 months.
- Be decisive — avoid wishy-washy language.${retryContext}`),
      new HumanMessage(`Company: ${profile.canonicalName} (${profile.ticker ?? 'private'})\nIndustry: ${profile.industry}\n\n${evidenceContext}`),
    ]);

    const completedAt = new Date().toISOString();
    return {
      investmentDecision: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Investment decision made', `${result.recommendation}, Score: ${result.investmentScore}/100${isRetry ? ' (retry)' : ''}`)],
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
