import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { CritiqueResultSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function critiqueAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'critiqueAgent';
  logger.info({ agentName, retryCount: state.retryCount }, 'Agent started');

  try {
    const decision = state.investmentDecision!;
    const profile = state.companyProfile!;

    const evidenceSummary = `
RESEARCH EVIDENCE:
- Financial Score: ${state.financialMetrics?.financialStrengthScore ?? 'N/A'}/100
  (Revenue growth: ${state.financialMetrics?.revenueGrowthYoY != null ? `${(state.financialMetrics.revenueGrowthYoY * 100).toFixed(1)}%` : 'N/A'})
- Risk Score: ${state.riskAssessment?.riskScore ?? 'N/A'}/100 (${state.riskAssessment?.overallRiskLevel ?? 'N/A'})
- Competitive Score: ${state.competitivePosition?.competitiveScore ?? 'N/A'}/100 (moat: ${state.competitivePosition?.moatStrength ?? 'N/A'})
- Management Score: ${state.managementQuality?.managementScore ?? 'N/A'}/100
- News Sentiment: ${state.newsAnalysis?.overallNewsSentiment ?? 'N/A'} (${state.newsAnalysis?.newsSentimentScore ?? 'N/A'}/100)
- Valuation: ${state.valuationMetrics?.valuationVsPeers ?? 'N/A'} vs peers
- Macro Score: ${state.macroFactors?.macroScore ?? 'N/A'}/100
- Overall Confidence: ${state.evidenceBundle?.overallConfidenceScore ?? 'N/A'}/100
`.trim();

    const decisionSummary = `
INVESTMENT DECISION:
- Recommendation: ${decision.recommendation}
- Investment Score: ${decision.investmentScore}/100
- Rubric Scores: Growth=${decision.rubricScores.growth}/10, Moat=${decision.rubricScores.moat}/10, Valuation=${decision.rubricScores.valuation}/10, Management=${decision.rubricScores.management}/10, Risk=${decision.rubricScores.risk}/10
- Pros: ${decision.pros.join(' | ')}
- Cons: ${decision.cons.join(' | ')}
- Key Assumptions: ${decision.keyAssumptions.join(' | ')}
- Rationale: ${decision.decisionRationale}
`.trim();

    const model = llmProvider.getStructuredModel(CritiqueResultSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a critical reviewer. Check whether the investment decision for ${profile.canonicalName} is well-supported by the research evidence.

Check for:
1. Inconsistencies between rubric scores and evidence scores (e.g., growth score=9 but revenue growth is negative).
2. Pros/cons that are not supported by any specific research finding.
3. A recommendation inconsistent with the overall confidence score (e.g., STRONG_BUY with confidence 35/100).
4. Overly optimistic or pessimistic claims not grounded in evidence.

If passedCritique=false, provide specific feedbackForDecisionAgent explaining what to fix.
If the decision is well-reasoned and evidence-backed, passedCritique=true with empty issues array.`),
      new HumanMessage(`${evidenceSummary}\n\n${decisionSummary}`),
    ]);

    // Increment retryCount when critique fails so the router can detect exhaustion via strict < comparison
    const newRetryCount = !result.passedCritique ? state.retryCount + 1 : state.retryCount;

    const completedAt = new Date().toISOString();
    logger.info({ agentName, passedCritique: result.passedCritique, newRetryCount }, 'Critique complete');

    return {
      critiqueResult: result,
      retryCount: newRetryCount,
      critiqueFeedback: result.feedbackForDecisionAgent,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, result.passedCritique ? 'Critique passed ✓' : `Critique flagged ${result.issues.length} issue(s)`, result.critiqueNotes)],
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
