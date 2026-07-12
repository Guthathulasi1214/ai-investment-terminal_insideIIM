

import yahooFinance from 'yahoo-finance2';

import { globalCache } from '../lib/cache/memoryCache.js';
import { logger } from '../lib/logger.js';
import { YAHOO_MODULES } from '../config/constants.js';

// Types

export interface YahooFinancialData {
  ticker: string;
  companyName: string;
  currentPrice: number | null;
  currency: string;
  marketCap: number | null;

  // Profitability
  totalRevenue: number | null;
  revenueGrowth: number | null;      // YoY as decimal e.g. 0.12 = 12%
  earningsGrowth: number | null;
  grossMargins: number | null;
  operatingMargins: number | null;
  profitMargins: number | null;
  ebitdaMargins: number | null;

  // Balance sheet / cash flow
  freeCashflow: number | null;
  totalDebt: number | null;
  totalCash: number | null;

  // Valuation multiples
  trailingPE: number | null;
  forwardPE: number | null;
  pegRatio: number | null;
  priceToBook: number | null;
  enterpriseValue: number | null;
  enterpriseToRevenue: number | null;
  enterpriseToEbitda: number | null;

  // Price context
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  beta: number | null;

  // Analyst sentiment
  recommendationMean: number | null;   // 1=Strong Buy → 5=Strong Sell
  numberOfAnalystOpinions: number | null;

  // Earnings
  trailingEps: number | null;
  forwardEps: number | null;
}

export interface YahooSearchResult {
  ticker: string;
  name: string;
  exchange: string;
  type: string;
}

// Repository functions

export async function searchTicker(query: string): Promise<YahooSearchResult[]> {
  const cacheKey = `search:${query.toLowerCase()}`;
  const cached = globalCache.get<YahooSearchResult[]>(cacheKey);
  if (cached) return cached;

  try {
    const results = await yahooFinance.search(query);
    const mapped: YahooSearchResult[] = (results.quotes ?? [])
      .filter((q: any) => q.quoteType === 'EQUITY' || q.quoteType === 'ETF')
      .slice(0, 5)
      .map((q: any) => ({
        ticker: q.symbol,
        name: q.shortname ?? q.longname ?? q.symbol,
        exchange: q.exchange ?? '',
        type: q.quoteType ?? '',
      }));
    globalCache.set(cacheKey, mapped);
    return mapped;
  } catch (err) {
    logger.error({ err, query }, 'Yahoo Finance search failed');
    return [];
  }
}

const pendingFinancialRequests = new Map<string, Promise<YahooFinancialData | null>>();

export async function getFinancialData(ticker: string): Promise<YahooFinancialData | null> {
  const cacheKey = `financials:${ticker.toUpperCase()}`;
  const cached = globalCache.get<YahooFinancialData>(cacheKey);
  if (cached) return cached;

  if (pendingFinancialRequests.has(cacheKey)) {
    return pendingFinancialRequests.get(cacheKey)!;
  }

  const promise = (async () => {
    try {
      const summary = await yahooFinance.quoteSummary(ticker, {
        modules: [...YAHOO_MODULES] as any,
      });

      const fd = summary.financialData;
      const ks = summary.defaultKeyStatistics;
      const sd = summary.summaryDetail;
      const price = summary.price;

      const data: YahooFinancialData = {
        ticker: ticker.toUpperCase(),
        companyName: price?.longName ?? price?.shortName ?? ticker,
        currentPrice: price?.regularMarketPrice ?? null,
        currency: price?.currency ?? 'USD',
        marketCap: price?.marketCap ?? sd?.marketCap ?? null,

        totalRevenue: fd?.totalRevenue ?? null,
        revenueGrowth: fd?.revenueGrowth ?? null,
        earningsGrowth: fd?.earningsGrowth ?? null,
        grossMargins: fd?.grossMargins ?? null,
        operatingMargins: fd?.operatingMargins ?? null,
        profitMargins: fd?.profitMargins ?? null,
        ebitdaMargins: fd?.ebitdaMargins ?? null,

        freeCashflow: fd?.freeCashflow ?? null,
        totalDebt: fd?.totalDebt ?? null,
        totalCash: fd?.totalCash ?? null,

        trailingPE: sd?.trailingPE ?? null,
        forwardPE: fd?.currentPrice && fd?.forwardEps ? fd.currentPrice / fd.forwardEps : (ks?.forwardPE ?? null),
        pegRatio: ks?.pegRatio ?? null,
        priceToBook: ks?.priceToBook ?? null,
        enterpriseValue: ks?.enterpriseValue ?? null,
        enterpriseToRevenue: ks?.enterpriseToRevenue ?? null,
        enterpriseToEbitda: ks?.enterpriseToEbitda ?? null,

        fiftyTwoWeekHigh: sd?.fiftyTwoWeekHigh ?? null,
        fiftyTwoWeekLow: sd?.fiftyTwoWeekLow ?? null,
        beta: sd?.beta ?? null,

        recommendationMean: fd?.recommendationMean ?? null,
        numberOfAnalystOpinions: fd?.numberOfAnalystOpinions ?? null,

        trailingEps: ks?.trailingEps ?? null,
        forwardEps: fd?.forwardEps ?? null,
      };

      globalCache.set(cacheKey, data);
      return data;
    } catch (err) {
      logger.error({ err, ticker }, 'Yahoo Finance quoteSummary failed');
      return null;
    } finally {
      pendingFinancialRequests.delete(cacheKey);
    }
  })();

  pendingFinancialRequests.set(cacheKey, promise);
  return promise;
}
