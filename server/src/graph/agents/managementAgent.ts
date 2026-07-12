

import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { ManagementQualitySchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { multiSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function managementAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'managementAgent';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const name = profile.canonicalName;

    const search = await multiSearch([
      `${name} CEO CFO executive team leadership background`,
      `${name} insider trading insider buying selling stock`,
      `${name} corporate governance board of directors`,
      `${name} CEO strategy vision capital allocation dividends buybacks`,
    ]);

    const context = search.results
      .map((r) => `${r.title}: ${r.content.slice(0, 350)}`)
      .join('\n\n');

    const model = llmProvider.getStructuredModel(ManagementQualitySchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a corporate governance analyst. Evaluate the management quality of ${name}.

Instructions:
- Profile the CEO and CFO with background and track record.
- Assess capital allocation: dividends, buybacks, acquisitions, R&D investments.
- Note any insider buying/selling patterns and what they signal.
- Flag any red flags: frequent CEO changes, accounting irregularities, governance concerns.
- managementScore (0-100): 100=exceptional management, 50=average, 0=serious concerns.`),
      new HumanMessage(`Company: ${name}
Industry: ${profile.industry}
Founded: ${profile.founded ?? 'Unknown'}

RESEARCH:
${context}`),
    ]);

    const completedAt = new Date().toISOString();
    return {
      managementQuality: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Management evaluation complete', `Score: ${result.managementScore}/100`)],
      citations: result.citations,
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
