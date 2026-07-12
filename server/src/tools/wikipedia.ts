
import { globalCache } from '../lib/cache/memoryCache.js';
import { logger } from '../lib/logger.js';

export interface WikipediaSummary {
  title: string;
  extract: string;      // Plain-text intro paragraph
  url: string;
  thumbnail: string | null;
}

export async function getWikipediaSummary(query: string): Promise<WikipediaSummary | null> {
  const cacheKey = `wiki:${query.toLowerCase()}`;
  const cached = globalCache.get<WikipediaSummary>(cacheKey);
  if (cached) return cached;

  try {
    // Step 1: find the closest page title via opensearch
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=1&format=json&origin=*`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json() as any[];
    const titles: string[] = searchData[1] ?? [];

    if (titles.length === 0) {
      logger.warn({ query }, 'Wikipedia: no results found');
      return null;
    }

    const title = titles[0];

    // Step 2: fetch the summary for that page
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const summaryRes = await fetch(summaryUrl, {
      headers: { 'User-Agent': 'AI-Investment-Research-Agent/1.0' },
    });

    if (!summaryRes.ok) {
      logger.warn({ title, status: summaryRes.status }, 'Wikipedia summary fetch failed');
      return null;
    }

    const data = await summaryRes.json() as any;

    const result: WikipediaSummary = {
      title: data.title ?? title,
      extract: data.extract ?? '',
      url: data.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
      thumbnail: data.thumbnail?.source ?? null,
    };

    globalCache.set(cacheKey, result);
    logger.info({ title }, 'Wikipedia summary fetched');
    return result;
  } catch (err) {
    logger.error({ err, query }, 'Wikipedia fetch failed');
    return null;
  }
}
