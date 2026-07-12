import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { AgentState } from '../state.js';
import { FinancialMetricsSchema } from '../../schemas/agentOutputs.js';
import { llmProvider } from '../../lib/llm/factory.js';
import { getFinancialData } from '../../tools/yahooFinance.js';
import { quickSearch } from '../../tools/tavily.js';
import { logger } from '../../lib/logger.js';
import { createAgentLogEntry, createTimelineEvent, handleAgentError, formatNumber } from './agentHelpers.js';

export async function financialAgent(state: AgentState): Promise<Partial<AgentState>> {
  const startedAt = new Date().toISOString();
  const agentName = 'financialAgent';
  logger.info({ agentName, ticker: state.companyProfile?.ticker }, 'Agent started');

  try {
    const profile = state.companyProfile;
    if (!profile) throw new Error('Company profile not available');

    let yahooData = null;
    if (profile.isPublic && profile.ticker) {
      yahooData = await getFinancialData(profile.ticker);
    }

    const [earningsSearch, financialSearch] = await Promise.all([
      quickSearch(`${profile.canonicalName} earnings revenue financial results 2024 2025`, {
        maxResults: 5,
        timeRange: 'year',
        includeDomains: ['reuters.com', 'bloomberg.com', 'wsj.com', 'ft.com', 'seekingalpha.com', 'finance.yahoo.com'],
      }),
      quickSearch(`${profile.canonicalName} financial performance profit margin cash flow`, {
        maxResults: 3,
        timeRange: 'year',
      }),
    ]);

    // Margins are shown in both forms so the LLM knows exactly what decimal to output
    const yahooContext = yahooData
      ? `
YAHOO FINANCE DATA (use these exact values — do NOT round to 0):
- Revenue: ${formatNumber(yahooData.totalRevenue)} (absolute USD, e.g. 394000000000)
- Revenue Growth YoY: ${yahooData.revenueGrowth != null ? `${(yahooData.revenueGrowth * 100).toFixed(2)}% (= ${yahooData.revenueGrowth} as decimal)` : 'N/A'}
- Earnings Growth YoY: ${yahooData.earningsGrowth != null ? `${(yahooData.earningsGrowth * 100).toFixed(2)}% (= ${yahooData.earningsGrowth} as decimal)` : 'N/A'}
- Gross Margin: ${yahooData.grossMargins != null ? `${(yahooData.grossMargins * 100).toFixed(2)}% (= ${yahooData.grossMargins} as decimal)` : 'N/A'}
- Operating Margin: ${yahooData.operatingMargins != null ? `${(yahooData.operatingMargins * 100).toFixed(2)}% (= ${yahooData.operatingMargins} as decimal)` : 'N/A'}
- Net Margin: ${yahooData.profitMargins != null ? `${(yahooData.profitMargins * 100).toFixed(2)}% (= ${yahooData.profitMargins} as decimal)` : 'N/A'}
- EBITDA Margin: ${yahooData.ebitdaMargins != null ? `${(yahooData.ebitdaMargins * 100).toFixed(2)}% (= ${yahooData.ebitdaMargins} as decimal)` : 'N/A'}
- Free Cash Flow: ${formatNumber(yahooData.freeCashflow)} (absolute USD)
- Total Debt: ${formatNumber(yahooData.totalDebt)} (absolute USD)
- Total Cash: ${formatNumber(yahooData.totalCash)} (absolute USD)
- Market Cap: ${formatNumber(yahooData.marketCap)} (absolute USD)
- Trailing EPS: ${yahooData.trailingEps ?? 'N/A'}
- Forward EPS: ${yahooData.forwardEps ?? 'N/A'}
- Analyst Recommendation Mean: ${yahooData.recommendationMean ?? 'N/A'} (1=Strong Buy, 5=Strong Sell)

IMPORTANT: Margins above are shown in BOTH percent and decimal forms. You MUST output the DECIMAL form (e.g. 0.435 not 43.5) in the schema.
If a Yahoo Finance value shows N/A, OMIT that field from the schema (do not use 0 as a placeholder).
`
      : 'Yahoo Finance data not available (private company or data retrieval failed).';

    const webContext = [
      ...earningsSearch.results.map((r) => `• ${r.title}: ${r.content.slice(0, 300)}`),
      ...financialSearch.results.map((r) => `• ${r.title}: ${r.content.slice(0, 200)}`),
    ].join('\n');

    const model = llmProvider.getStructuredModel(FinancialMetricsSchema, { temperature: 0 });

    const result = await model.invoke([
      new SystemMessage(`You are a CFA-level financial analyst. Analyze the financial health of ${profile.canonicalName}.

Instructions:
- ALL margin fields (grossMargin, operatingMargin, netMargin, ebitdaMargin) must be in DECIMAL form (0 to 1), e.g. 0.435 for 43.5%.
- ALL growth fields (revenueGrowthYoY, earningsGrowthYoY) must be in DECIMAL form (-1 to 1), e.g. 0.08 for 8% growth.
- ALL currency fields (totalRevenue, totalDebt, totalCash, freeCashflow) must be in absolute USD, e.g. 90000000000 for $90B.
- If Yahoo Finance data is N/A for a field, OMIT that field (do not put 0).
- Compute financialStrengthScore (0-100): 80+ = excellent, 60-79 = good, 40-59 = fair, below 40 = concerning.
- List red flags (e.g. negative FCF, declining margins, high leverage). Use empty array if none.
- Include citations for data sources.`),
      new HumanMessage(`
Company: ${profile.canonicalName} (${profile.ticker ?? 'private'})
Industry: ${profile.industry}

${yahooContext}

RECENT FINANCIAL NEWS:
${webContext || 'No relevant financial news found.'}

Sources to cite:
${yahooData ? `- Yahoo Finance: https://finance.yahoo.com/quote/${profile.ticker}` : ''}
${earningsSearch.results.slice(0, 3).map((r) => `- ${r.title}: ${r.url}`).join('\n')}
`),
    ]);

    const completedAt = new Date().toISOString();

    return {
      financialMetrics: result,
      agentExecutionLog: [createAgentLogEntry(agentName, 'completed', startedAt, completedAt, null, null)],
      researchTimeline: [createTimelineEvent(agentName, 'Financial analysis complete', `Score: ${result.financialStrengthScore}/100`)],
      citations: result.citations,
    };
  } catch (err) {
    return handleAgentError(agentName, err, startedAt);
  }
}
