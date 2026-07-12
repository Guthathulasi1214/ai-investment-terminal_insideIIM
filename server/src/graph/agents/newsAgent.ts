import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { NewsAnalysisSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { multiSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function newsAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'newsAgent';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const name = profile.canonicalName;

    const newsSearch = await multiSearch([
      `${name} latest news 2025`,
      `${name} earnings results quarterly`,
      `${name} product launch acquisition partnership 2025`,
      `${name} lawsuit regulatory investigation`,
      `${name} CEO management changes leadership`,
    ]);

    const context = newsSearch.results
      .map((r, i) => `[${i + 1}] "${r.title}"\nDate: ${r.publishedDate ?? 'Unknown'}\nSource: ${r.url}\nContent: ${r.content.slice(0, 400)}`)
      .join('\n\n');

    const model = llmProvider.getStructuredModel(NewsAnalysisSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a financial news analyst. Analyze recent news about ${name} for investment purposes.

Instructions:
- Identify 8-10 most investment-relevant news items from the provided results.
- Classify each by category (earnings, product, legal, management, macro, competition, partnership, general).
- Assign sentiment (very_positive to very_negative) and impact (high/medium/low) to each item.
- Identify recurring themes across all articles.
- Compute newsSentimentScore (0-100): 100=extremely positive news, 50=neutral, 0=very negative.
- Major events = high-impact events in last 3 months that materially affect investment thesis.`),
      new HumanMessage(`Company: ${name}\nIndustry: ${profile.industry}\n\nRECENT NEWS ARTICLES:\n${context}`),
    ]);

    const completedAt = new Date().toISOString();

    return {
      newsAnalysis: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'News analysis complete', `${result.newsItems.length} articles, sentiment: ${result.overallNewsSentiment}`)],
      citations: result.citations,
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
