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

    // Fetch supporting data. Each call handles its own failure gracefully.
    const [tickerResults, wikiSummary, webSearch] = await Promise.all([
      searchTicker(companyName),
      getWikipediaSummary(companyName),
      quickSearch(`"${companyName}" company overview stock ticker`, { maxResults: 3 }),
    ]);

    logger.info(
      { tickerCount: tickerResults.length, hasWiki: !!wikiSummary, webResultCount: webSearch.results.length },
      'identifyCompany: data gathering complete'
    );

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

    // First attempt: structured output (Gemini JSON mode)
    let result;
    try {
      const model = llmProvider.getStructuredModel(CompanyProfileSchema, { temperature: 0 });
      result = await model.invoke([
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
      logger.info({ canonicalName: result.canonicalName, ticker: result.ticker }, 'identifyCompany: structured output succeeded');
    } catch (structuredErr) {
      // Structured output can fail on cold starts or when the model returns malformed JSON.
      // Fall back to plain model + manual parse to avoid killing the entire graph.
      logger.warn({ err: structuredErr, companyName }, 'identifyCompany: structured output failed, attempting plain fallback');

      const plainModel = llmProvider.getModel({ temperature: 0 });
      const fallbackResponse = await plainModel.invoke([
        new SystemMessage(`You are a financial data expert. Respond with ONLY valid JSON matching this shape exactly, no markdown:
{
  "canonicalName": string,
  "ticker": string | null,
  "exchange": string | null,
  "isin": string | null,
  "isPublic": boolean,
  "isAmbiguous": boolean,
  "isUnresolvable": boolean,
  "clarificationNeeded": string | null,
  "industry": string,
  "sector": string,
  "country": string,
  "description": string,
  "founded": string | null,
  "employees": number | null,
  "website": string | null,
  "citations": []
}`),
        new HumanMessage(`Identify this company: "${companyName}"\n\nContext:\n${context}`),
      ]);

      const raw = typeof fallbackResponse.content === 'string'
        ? fallbackResponse.content
        : JSON.stringify(fallbackResponse.content);

      // Strip markdown code fences if present
      const jsonStr = raw.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '').trim();
      const parsed = JSON.parse(jsonStr);
      result = CompanyProfileSchema.parse(parsed);
      logger.info({ canonicalName: result.canonicalName, ticker: result.ticker }, 'identifyCompany: fallback parse succeeded');
    }

    const completedAt = new Date().toISOString();
    const logEntry = createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null);
    const timeline = createTimelineEvent(agentName, 'Company identified', `Resolved "${companyName}" → ${result.canonicalName} (${result.ticker ?? 'private'})`);

    logger.info(
      { isAmbiguous: result.isAmbiguous, isUnresolvable: result.isUnresolvable, canonicalName: result.canonicalName },
      'identifyCompany: routing decision'
    );

    return {
      companyProfile: result,
      isAmbiguous: result.isAmbiguous,
      isUnresolvable: result.isUnresolvable,
      agentExecutionLog: [logEntry],
      researchTimeline: [timeline],
      citations: result.citations,
    };
  } catch (err) {
    // Log the full error so Render logs reveal exactly what went wrong
    logger.error({ err, companyName: state.companyName, errMessage: err instanceof Error ? err.message : String(err) }, 'identifyCompany: FATAL — agent failed, routing to END');
    const baseError = handleAgentError(agentName, err, startedAt);
    // isUnresolvable routes the graph to END — avoids null-profile crashes downstream
    return { ...baseError, isUnresolvable: true, companyProfile: null };
  }
}
