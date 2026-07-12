

import { env } from '../../config/env.js';
import { logger } from '../logger.js';
import type { ILLMProvider } from './types.js';
import { GeminiProvider } from './providers/gemini.js';
import { OpenAIProvider } from './providers/openai.js';
import { AnthropicProvider } from './providers/anthropic.js';
import { OpenRouterProvider } from './providers/openrouter.js';

// Factory function

function createLLMProvider(): ILLMProvider {
  switch (env.LLM_PROVIDER) {
    case 'gemini':
      logger.info({ provider: 'gemini', model: 'gemini-2.0-flash-lite' }, 'LLM provider initialized');
      return new GeminiProvider();


    case 'openai':
      logger.info({ provider: 'openai', model: 'gpt-4o' }, 'LLM provider initialized');
      return new OpenAIProvider();

    case 'anthropic':
      logger.info({ provider: 'anthropic', model: 'claude-3-5-sonnet-20241022' }, 'LLM provider initialized');
      return new AnthropicProvider();

    case 'openrouter': {
      const model = env.OPENROUTER_MODEL ?? 'openrouter/auto';
      logger.info({ provider: 'openrouter', model }, 'LLM provider initialized');
      return new OpenRouterProvider();
    }
    default:
      throw new Error(`Unsupported LLM_PROVIDER: ${env.LLM_PROVIDER}`);
  }
}

// Singleton export — created once, shared across all agents

export const llmProvider: ILLMProvider = createLLMProvider();
