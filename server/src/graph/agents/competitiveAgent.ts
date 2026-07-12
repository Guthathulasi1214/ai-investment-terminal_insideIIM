

import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { CompetitivePositionSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { deepSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function competitiveAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'competitiveAgent';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const name = profile.canonicalName;

    const [competitorsSearch, moatSearch, marketSearch] = await Promise.all([
      deepSearch(`${name} competitors market share competitive landscape ${profile.industry}`, { maxResults: 8 }),
      deepSearch(`${name} competitive advantage moat barriers to entry`, { maxResults: 5 }),
      deepSearch(`${name} total addressable market TAM industry size ${profile.sector}`, { maxResults: 5 }),
    ]);

    const context = [
      ...competitorsSearch.results.map((r) => `[COMP] ${r.title}: ${r.content.slice(0, 300)}`),
      ...moatSearch.results.map((r) => `[MOAT] ${r.title}: ${r.content.slice(0, 300)}`),
      ...marketSearch.results.map((r) => `[MARKET] ${r.title}: ${r.content.slice(0, 200)}`),
    ].join('\n\n');

    const model = llmProvider.getStructuredModel(CompetitivePositionSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a competitive strategy analyst. Analyze the competitive position of ${name}.

Instructions:
- Identify 3-5 direct competitors with their strengths, weaknesses, and threat level.
- Assess market position (leader/challenger/follower/niche).
- Evaluate moat strength (wide/narrow/none) and its sources.
- Compute competitiveScore (0-100): 100=dominant position, 50=average, 0=weak position.
- Be specific: cite actual competitor names, market share data where available.`),
      new HumanMessage(`Company: ${name}
Industry: ${profile.industry} | Sector: ${profile.sector}
Description: ${profile.description}

RESEARCH DATA:
${context}`),
    ]);

    const completedAt = new Date().toISOString();
    return {
      competitivePosition: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Competitive analysis complete', `Position: ${result.marketPosition}, Moat: ${result.moatStrength}`)],
      citations: result.citations,
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
