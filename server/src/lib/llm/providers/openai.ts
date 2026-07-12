

import { ChatOpenAI } from '@langchain/openai';
import type { ZodSchema } from 'zod';
import type { ILLMProvider, LLMConfig } from '../types.js';
import { env } from '../../../config/env.js';

export class OpenAIProvider implements ILLMProvider {
  readonly providerName = 'openai';
  readonly defaultModel = 'gpt-4o';

  getModel(config: LLMConfig = {}) {
    return new ChatOpenAI({
      model: config.modelOverride ?? this.defaultModel,
      apiKey: env.OPENAI_API_KEY,
      temperature: config.temperature ?? 0,
      maxTokens: config.maxTokens,
      maxRetries: 2,
    });
  }

  getStructuredModel<T>(schema: ZodSchema<T>, config: LLMConfig = {}) {
    const model = this.getModel(config);
    return model.withStructuredOutput(schema) as unknown as import('@langchain/core/runnables').Runnable<unknown, T>;
  }
}
