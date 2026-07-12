import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { EvidenceBundleLLMSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { CONFIDENCE_WEIGHTS } from '../../config/constants.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function evidenceAggregatorAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'evidenceAggregator';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;

    const financial  = state.financialMetrics?.financialStrengthScore ?? 50;
    const risk       = state.riskAssessment?.riskScore ?? 50;
    const news       = state.newsAnalysis?.newsSentimentScore ?? 50;
    const valuation  = state.valuationMetrics?.valuationScore ?? 50;
    const competition = state.competitivePosition?.competitiveScore ?? 50;
    const management = state.managementQuality?.managementScore ?? 50;
    const sentiment  = state.sentimentAnalysis?.sentimentScore ?? 50;

    // Confidence is computed deterministically here, not by the LLM, to prevent hallucination
    const confidenceBreakdown = {
      financialHealth: {
        score: financial, weight: CONFIDENCE_WEIGHTS.financialHealth,
        weightedScore: financial * CONFIDENCE_WEIGHTS.financialHealth,
        rationale: state.financialMetrics?.financialStrengthRationale ?? 'No data',
      },
      riskAssessment: {
        score: risk, weight: CONFIDENCE_WEIGHTS.riskAssessment,
        weightedScore: risk * CONFIDENCE_WEIGHTS.riskAssessment,
        rationale: state.riskAssessment?.riskRationale ?? 'No data',
      },
      newsSentiment: {
        score: news, weight: CONFIDENCE_WEIGHTS.newsSentiment,
        weightedScore: news * CONFIDENCE_WEIGHTS.newsSentiment,
        rationale: `Overall news sentiment: ${state.newsAnalysis?.overallNewsSentiment ?? 'unknown'}`,
      },
      valuation: {
        score: valuation, weight: CONFIDENCE_WEIGHTS.valuation,
        weightedScore: valuation * CONFIDENCE_WEIGHTS.valuation,
        rationale: state.valuationMetrics?.valuationRationale ?? 'No data',
      },
      competition: {
        score: competition, weight: CONFIDENCE_WEIGHTS.competition,
        weightedScore: competition * CONFIDENCE_WEIGHTS.competition,
        rationale: state.competitivePosition?.competitiveRationale ?? 'No data',
      },
      management: {
        score: management, weight: CONFIDENCE_WEIGHTS.management,
        weightedScore: management * CONFIDENCE_WEIGHTS.management,
        rationale: state.managementQuality?.managementRationale ?? 'No data',
      },
      marketSentiment: {
        score: sentiment, weight: CONFIDENCE_WEIGHTS.marketSentiment,
        weightedScore: sentiment * CONFIDENCE_WEIGHTS.marketSentiment,
        rationale: state.sentimentAnalysis?.sentimentSummary ?? 'No data',
      },
      totalConfidence: Math.round(
        financial   * CONFIDENCE_WEIGHTS.financialHealth +
        risk        * CONFIDENCE_WEIGHTS.riskAssessment +
        news        * CONFIDENCE_WEIGHTS.newsSentiment +
        valuation   * CONFIDENCE_WEIGHTS.valuation +
        competition * CONFIDENCE_WEIGHTS.competition +
        management  * CONFIDENCE_WEIGHTS.management +
        sentiment   * CONFIDENCE_WEIGHTS.marketSentiment
      ),
    };

    const evidenceContext = `
Company: ${profile.canonicalName}

FINANCIAL HEALTH: Score ${financial}/100
${state.financialMetrics?.financialStrengthRationale ?? 'Data unavailable'}
Red flags: ${state.financialMetrics?.redFlags?.join(', ') || 'None'}

NEWS SENTIMENT: Score ${news}/100 (${state.newsAnalysis?.overallNewsSentiment})
Themes: ${state.newsAnalysis?.keyThemes?.join(', ') || 'None'}
Major events: ${state.newsAnalysis?.majorEvents?.join('; ') || 'None'}

COMPETITIVE POSITION: Score ${competition}/100 (${state.competitivePosition?.marketPosition})
Moat: ${state.competitivePosition?.moatStrength} — ${state.competitivePosition?.moatSources?.join(', ')}

MANAGEMENT: Score ${management}/100
${state.managementQuality?.managementRationale ?? 'Data unavailable'}

RISK: Score ${risk}/100 (${state.riskAssessment?.overallRiskLevel})
Key risks: ${state.riskAssessment?.keyRisks?.join('; ') || 'None'}

VALUATION: Score ${valuation}/100 (${state.valuationMetrics?.valuationVsPeers ?? 'unknown'} vs peers)
${state.valuationMetrics?.valuationRationale ?? 'Data unavailable'}

MACRO: Score ${state.macroFactors?.macroScore ?? 'N/A'}/100
${state.macroFactors?.macroRationale ?? 'Data unavailable'}

SENTIMENT: Score ${sentiment}/100 (${state.sentimentAnalysis?.sentimentTrend ?? 'unknown'} trend)

COMPUTED CONFIDENCE: ${confidenceBreakdown.totalConfidence}/100
`.trim();

    const model = llmProvider.getStructuredModel(EvidenceBundleLLMSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a senior investment analyst. Synthesize all research evidence for ${profile.canonicalName}.

Instructions:
- Extract 5 key investment strengths from the evidence.
- Extract 5 key investment weaknesses or concerns.
- Identify any conflicting signals between different research areas.
- Use the provided confidence score (${confidenceBreakdown.totalConfidence}/100) as overallConfidenceScore.
- aggregationNotes: note any data gaps or low-confidence areas.`),
      new HumanMessage(evidenceContext),
    ]);

    const finalResult = {
      ...result,
      confidenceBreakdown,
      overallConfidenceScore: confidenceBreakdown.totalConfidence,
    };

    const completedAt = new Date().toISOString();
    return {
      evidenceBundle: finalResult,
      confidenceBreakdown,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Evidence aggregated', `Confidence: ${confidenceBreakdown.totalConfidence}/100`)],
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
