

import { tavily } from '@tavily/core';
import { globalCache } from '../lib/cache/memoryCache.js';
import { logger } from '../lib/logger.js';
import { env } from '../config/env.js';

// Types

export interface SearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
  publishedDate?: string;
}

export interface SearchResponse {
  results: SearchResult[];
  answer: string | null;
  query: string;
  searchedAt: string;
}

// Client singleton

const client = tavily({ apiKey: env.TAVILY_API_KEY });

// Repository functions

export async function quickSearch(
  query: string,
  options: { maxResults?: number; includeDomains?: string[]; timeRange?: 'day' | 'week' | 'month' | 'year' } = {}
): Promise<SearchResponse> {
  const cacheKey = `tavily:quick:${JSON.stringify({ query, options })}`;
  const cached = globalCache.get<SearchResponse>(cacheKey);
  if (cached) return cached;

  try {
    const response = await client.search(query, {
      searchDepth: 'basic',
      maxResults: options.maxResults ?? 5,
      includeAnswer: true,
      includeRawContent: false,
      includeDomains: options.includeDomains,
      timeRange: options.timeRange,
    });

    const result: SearchResponse = {
      results: (response.results ?? []).map((r: any) => ({
        title: r.title ?? '',
        url: r.url ?? '',
        content: r.content ?? '',
        score: r.score ?? 0,
        publishedDate: r.publishedDate,
      })),
      answer: response.answer ?? null,
      query,
      searchedAt: new Date().toISOString(),
    };

    globalCache.set(cacheKey, result);
    logger.info({ query, resultCount: result.results.length }, 'Tavily quick search done');
    return result;
  } catch (err) {
    logger.error({ err, query }, 'Tavily quick search failed');
    return { results: [], answer: null, query, searchedAt: new Date().toISOString() };
  }
}

export async function deepSearch(
  query: string,
  options: { maxResults?: number; includeDomains?: string[]; timeRange?: 'day' | 'week' | 'month' | 'year' } = {}
): Promise<SearchResponse> {
  const cacheKey = `tavily:deep:${JSON.stringify({ query, options })}`;
  const cached = globalCache.get<SearchResponse>(cacheKey);
  if (cached) return cached;

  try {
    const response = await client.search(query, {
      searchDepth: 'advanced',
      maxResults: options.maxResults ?? 10,
      includeAnswer: true,
      includeRawContent: false,
      includeDomains: options.includeDomains,
      timeRange: options.timeRange,
    });

    const result: SearchResponse = {
      results: (response.results ?? []).map((r: any) => ({
        title: r.title ?? '',
        url: r.url ?? '',
        content: r.content ?? '',
        score: r.score ?? 0,
        publishedDate: r.publishedDate,
      })),
      answer: response.answer ?? null,
      query,
      searchedAt: new Date().toISOString(),
    };

    globalCache.set(cacheKey, result);
    logger.info({ query, resultCount: result.results.length }, 'Tavily deep search done');
    return result;
  } catch (err) {
    logger.error({ err, query }, 'Tavily deep search failed');
    return { results: [], answer: null, query, searchedAt: new Date().toISOString() };
  }
}

export async function multiSearch(queries: string[]): Promise<SearchResponse> {
  const allResults: SearchResult[] = [];
  const seenUrls = new Set<string>();
  let combinedAnswer = '';

  for (const query of queries) {
    const res = await quickSearch(query);
    if (res.answer) combinedAnswer += res.answer + ' ';
    for (const r of res.results) {
      if (!seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        allResults.push(r);
      }
    }
  }

  return {
    results: allResults.sort((a, b) => b.score - a.score).slice(0, 15),
    answer: combinedAnswer.trim() || null,
    query: queries.join(' | '),
    searchedAt: new Date().toISOString(),
  };
}
