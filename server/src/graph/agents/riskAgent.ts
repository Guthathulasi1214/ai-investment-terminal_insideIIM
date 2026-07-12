

import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { RiskAssessmentSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { multiSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function riskAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'riskAgent';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const name = profile.canonicalName;

    const search = await multiSearch([
      `${name} business risks challenges threats 2024 2025`,
      `${name} regulatory investigation lawsuit antitrust`,
      `${name} ESG environmental social governance rating`,
      `${name} geopolitical risk supply chain exposure`,
      `${name} financial risk debt liquidity concerns`,
    ]);

    const context = search.results
      .map((r) => `${r.title}: ${r.content.slice(0, 350)}`)
      .join('\n\n');

    const model = llmProvider.getStructuredModel(RiskAssessmentSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a risk analyst. Identify and assess risks for ${name}.

Instructions:
- Identify 5-8 material risks covering: business, regulatory, financial, operational, macro, ESG, geopolitical.
- Assign severity (critical/high/medium/low) and likelihood (high/medium/low) to each.
- Note mitigating factors that reduce each risk.
- riskScore (0-100): 100=very low risk/safe, 50=moderate risk, 0=extreme risk.
  Note: high score = FAVORABLE (low risk), low score = UNFAVORABLE (high risk).
- overallRiskLevel: very_high, high, medium, or low.`),
      new HumanMessage(`Company: ${name}
Industry: ${profile.industry} | Country: ${profile.country}
Description: ${profile.description}

RISK RESEARCH:
${context}`),
    ]);

    const completedAt = new Date().toISOString();
    return {
      riskAssessment: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Risk assessment complete', `Overall: ${result.overallRiskLevel}, Score: ${result.riskScore}/100`)],
      citations: result.citations,
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
