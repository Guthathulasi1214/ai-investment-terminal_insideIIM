import { ChatOpenAI } from '@langchain/openai';
import type { ZodSchema } from 'zod';
import type { ILLMProvider, LLMConfig } from '../types.js';
import { env } from '../../../config/env.js';

export class OpenRouterProvider implements ILLMProvider {
  readonly providerName = 'openrouter';
  // openrouter/free auto-selects an available free model — user can override via OPENROUTER_MODEL
  readonly defaultModel = 'openrouter/auto';

  getModel(config: LLMConfig = {}) {
    return new ChatOpenAI({
      model: config.modelOverride ?? env.OPENROUTER_MODEL ?? this.defaultModel,
      apiKey: env.OPENROUTER_API_KEY,
      temperature: config.temperature ?? 0,
      maxTokens: config.maxTokens,
      maxRetries: 2,
      configuration: {
        baseURL: 'https://openrouter.ai/api/v1',
        defaultHeaders: {
          'HTTP-Referer': 'https://ai-investment-terminal-inside-iim.vercel.app',
          'X-Title': 'AI Investment Research Terminal',
        },
      },
    });
  }

  getStructuredModel<T>(schema: ZodSchema<T>, config: LLMConfig = {}) {
    const model = this.getModel(config);
    return model.withStructuredOutput(schema) as unknown as import('@langchain/core/runnables').Runnable<unknown, T>;
  }
}
