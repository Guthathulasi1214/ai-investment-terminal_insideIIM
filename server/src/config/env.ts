import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  LLM_PROVIDER: z.enum(['gemini', 'openai', 'anthropic', 'openrouter']).default('gemini'),
  GOOGLE_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().optional(),

  TAVILY_API_KEY: z.string().min(1, 'TAVILY_API_KEY is required'),
  FINNHUB_API_KEY: z.string().optional(),

  PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  ALLOWED_ORIGIN: z.string().default('http://localhost:5173'),

  RATE_LIMIT_MAX: z.coerce.number().default(10),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60_000),

  CACHE_TTL_MS: z.coerce.number().default(300_000),

  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:\n', parsed.error.format());
  process.exit(1);
}

const data = parsed.data;

// Ensure the correct API key exists for the chosen LLM provider
if (data.LLM_PROVIDER === 'gemini' && !data.GOOGLE_API_KEY) {
  console.error('❌ LLM_PROVIDER=gemini requires GOOGLE_API_KEY to be set.');
  process.exit(1);
}
if (data.LLM_PROVIDER === 'openai' && !data.OPENAI_API_KEY) {
  console.error('❌ LLM_PROVIDER=openai requires OPENAI_API_KEY to be set.');
  process.exit(1);
}
if (data.LLM_PROVIDER === 'anthropic' && !data.ANTHROPIC_API_KEY) {
  console.error('❌ LLM_PROVIDER=anthropic requires ANTHROPIC_API_KEY to be set.');
  process.exit(1);
}
if (data.LLM_PROVIDER === 'openrouter' && !data.OPENROUTER_API_KEY) {
  console.error('❌ LLM_PROVIDER=openrouter requires OPENROUTER_API_KEY to be set.');
  process.exit(1);
}

export const env = data;
export type Env = typeof data;
