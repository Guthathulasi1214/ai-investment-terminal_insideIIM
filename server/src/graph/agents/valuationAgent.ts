

import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { ValuationMetricsSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { getFinancialData } from '../../tools/yahooFinance.js';
import { quickSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError, formatNumber } from './agentHelpers.js';

export async function valuationAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'valuationAgent';
  logger.info({ agentName }, 'Agent started');

  try {
    const profile = state.companyProfile!;
    const name = profile.canonicalName;

    let yahooData = null;
    if (profile.isPublic && profile.ticker) {
      yahooData = await getFinancialData(profile.ticker);
    }

    const [peerSearch, analystSearch] = await Promise.all([
      quickSearch(`${profile.industry} peer comparison valuation multiples P/E EV/EBITDA average`, { maxResults: 5 }),
      quickSearch(`${name} stock valuation analyst price target fair value intrinsic value`, { maxResults: 5 }),
    ]);

    const yahooContext = yahooData ? `
YAHOO FINANCE VALUATION DATA:
- Current Price: ${formatNumber(yahooData.currentPrice)} (${yahooData.currency})
- Market Cap: ${formatNumber(yahooData.marketCap)}
- Trailing P/E: ${yahooData.trailingPE ?? 'N/A'}
- Forward P/E: ${yahooData.forwardPE ?? 'N/A'}
- PEG Ratio: ${yahooData.pegRatio ?? 'N/A'}
- P/B Ratio: ${yahooData.priceToBook ?? 'N/A'}
- Enterprise Value: ${formatNumber(yahooData.enterpriseValue)}
- EV/Revenue: ${yahooData.enterpriseToRevenue ?? 'N/A'}
- EV/EBITDA: ${yahooData.enterpriseToEbitda ?? 'N/A'}
- 52-week High: ${formatNumber(yahooData.fiftyTwoWeekHigh)}
- 52-week Low: ${formatNumber(yahooData.fiftyTwoWeekLow)}
- Beta: ${yahooData.beta ?? 'N/A'}
- Revenue Growth: ${formatNumber(yahooData.revenueGrowth, true)}
- Free Cash Flow: ${formatNumber(yahooData.freeCashflow)}
` : 'Yahoo Finance data not available.';

    const webContext = [
      ...peerSearch.results.map((r) => `[PEERS] ${r.title}: ${r.content.slice(0, 250)}`),
      ...analystSearch.results.map((r) => `[ANALYST] ${r.title}: ${r.content.slice(0, 250)}`),
    ].join('\n');

    const model = llmProvider.getStructuredModel(ValuationMetricsSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a valuation expert. Assess the valuation of ${name}.

Instructions:
- Compare current multiples against sector averages to determine premium/discount.
- Provide a directional DCF estimate if data allows (not a precise number — a range).
- valuationScore (0-100): 100=deeply undervalued, 50=fairly valued, 0=extremely overvalued.
- valuationVsPeers: "premium", "fair", or "discount" vs peer group.
- premiumDiscountPct: positive = trading at premium to peers, negative = discount.`),
      new HumanMessage(`Company: ${name}
Industry: ${profile.industry}

${yahooContext}

PEER & ANALYST DATA:
${webContext}`),
    ]);

    const completedAt = new Date().toISOString();
    return {
      valuationMetrics: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Valuation analysis complete', `Score: ${result.valuationScore}/100, vs peers: ${result.valuationVsPeers}`)],
      citations: result.citations,
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
