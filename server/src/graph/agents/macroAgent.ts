

import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { MacroFactorsSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { multiSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function macroAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'macroAgent';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const name = profile.canonicalName;

    const search = await multiSearch([
      `${profile.sector} sector outlook 2025 macroeconomic trends`,
      `interest rate impact on ${profile.industry} companies`,
      `${name} geopolitical exposure international revenue`,
      `${profile.sector} regulatory changes government policy 2025`,
      `inflation impact ${profile.industry} sector`,
    ]);

    const context = search.results
      .map((r) => `${r.title}: ${r.content.slice(0, 300)}`)
      .join('\n\n');

    const model = llmProvider.getStructuredModel(MacroFactorsSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a macroeconomic analyst. Assess macro factors affecting ${name}.

Instructions:
- Analyze how current interest rate environment affects this specific company/sector.
- Identify 3-5 sector tailwinds (macro trends that benefit this company).
- Identify 3-5 sector headwinds (macro trends that hurt this company).
- macroScore (0-100): 100=very favorable macro environment, 50=neutral, 0=very unfavorable.`),
      new HumanMessage(`Company: ${name}
Industry: ${profile.industry} | Sector: ${profile.sector} | Country: ${profile.country}

MACRO RESEARCH:
${context}`),
    ]);

    const completedAt = new Date().toISOString();
    return {
      macroFactors: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Macro analysis complete', `Score: ${result.macroScore}/100`)],
      citations: result.citations,
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
