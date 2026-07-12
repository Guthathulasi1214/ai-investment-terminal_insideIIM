

import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { SentimentAnalysisSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { getFinancialData } from '../../tools/yahooFinance.js';
import { multiSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError } from './agentHelpers.js';

export async function sentimentAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'sentimentAgent';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const name = profile.canonicalName;

    // Reuse cached Yahoo data (free — no extra API call)
    let yahooData = null;
    if (profile.isPublic && profile.ticker) {
      yahooData = await getFinancialData(profile.ticker);
    }

    const search = await multiSearch([
      `${name} analyst rating price target Wall Street recommendation`,
      `${name} institutional ownership hedge fund position`,
      `${name} short interest short squeeze bearish bullish`,
      `${name} investor sentiment retail investor opinion`,
    ]);

    const context = search.results
      .map((r) => `${r.title}: ${r.content.slice(0, 300)}`)
      .join('\n\n');

    const yahooSentiment = yahooData
      ? `Yahoo Finance Analyst Data:
- Recommendation Mean: ${yahooData.recommendationMean ?? 'N/A'} (1=Strong Buy, 5=Strong Sell)
- Number of Analysts: ${yahooData.numberOfAnalystOpinions ?? 'N/A'}`
      : '';

    const model = llmProvider.getStructuredModel(SentimentAnalysisSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a market sentiment analyst. Assess investor sentiment for ${name}.

Instructions:
- Use analyst ratings, institutional ownership, short interest data from Yahoo Finance.
- Evaluate social/media sentiment from news search results.
- sentimentScore (0-100): 100=extremely bullish, 50=neutral, 0=extremely bearish.
- sentimentTrend: has sentiment been improving, stable, or deteriorating recently?`),
      new HumanMessage(`Company: ${name}

${yahooSentiment}

SENTIMENT RESEARCH:
${context}`),
    ]);

    const completedAt = new Date().toISOString();
    return {
      sentimentAnalysis: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Sentiment analysis complete', `Score: ${result.sentimentScore}/100, Trend: ${result.sentimentTrend}`)],
      citations: result.citations,
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
