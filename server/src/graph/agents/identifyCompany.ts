import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { CompanyProfileSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { searchTicker } from '../../tools/yahooFinance.js';
import { getWikipediaSummary } from '../../tools/wikipedia.js';
import { quickSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function identifyCompanyAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'identifyCompany';
  logger.info({ agentName, companyName: state.companyName }, 'Agent started');

  try {
    const companyName = state.companyName.trim();

    const tickerResults = await searchTicker(companyName);
    const wikiSummary = await getWikipediaSummary(companyName);
    const webSearch = await quickSearch(`"${companyName}" company overview stock ticker`, { maxResults: 3 });

    const context = `
USER INPUT: "${companyName}"

YAHOO FINANCE SEARCH RESULTS:
${tickerResults.length > 0
  ? tickerResults.map((r, i) => `${i + 1}. ${r.name} (${r.ticker}) — ${r.exchange} [${r.type}]`).join('\n')
  : 'No ticker results found.'}

WIKIPEDIA SUMMARY:
${wikiSummary ? `Title: ${wikiSummary.title}\n${wikiSummary.extract.slice(0, 800)}` : 'No Wikipedia article found.'}

WEB SEARCH CONTEXT:
${webSearch.results.slice(0, 3).map((r) => `• ${r.title}: ${r.content.slice(0, 200)}`).join('\n')}
`.trim();

    const model = llmProvider.getStructuredModel(CompanyProfileSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a financial data expert. Resolve the company name to a canonical profile.
      
Rules:
- If the input clearly maps to one company, fill all fields as accurately as possible.
- Set isAmbiguous=true ONLY if the input matches multiple genuinely different companies (e.g. "Apple" is clear, but "Atlas" could be many companies).
- Set isUnresolvable=true ONLY if you cannot identify any company from the input.
- If ticker is not found via Yahoo Finance but you know it, use your knowledge.
- Always include citations for sources used.
- Use the Wikipedia URL as a citation if available.`),
      new HumanMessage(context),
    ]);

    const completedAt = new Date().toISOString();
    const logEntry = createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null);
    const timeline = createTimelineEvent(agentName, 'Company identified', `Resolved "${companyName}" → ${result.canonicalName} (${result.ticker ?? 'private'})`);

    return {
      companyProfile: result,
      isAmbiguous: result.isAmbiguous,
      isUnresolvable: result.isUnresolvable,
      agentExecutionLog: [logEntry],
      researchTimeline: [timeline],
      citations: result.citations,
    };
  } catch (err) {
    const baseError = handleAgentError(agentName, err, startedAt);
    // Mark unresolvable so routeAfterIdentify sends to END, preventing null-profile crashes downstream
    return { ...baseError, isUnresolvable: true, companyProfile: null };
  }
}
