

import { ChatAnthropic } from '@langchain/anthropic';
import type { ZodSchema } from 'zod';
import type { ILLMProvider, LLMConfig } from '../types.js';
import { env } from '../../../config/env.js';

export class AnthropicProvider implements ILLMProvider {
  readonly providerName = 'anthropic';
  readonly defaultModel = 'claude-3-5-sonnet-20241022';

  getModel(config: LLMConfig = {}) {
    return new ChatAnthropic({
      model: config.modelOverride ?? this.defaultModel,
      apiKey: env.ANTHROPIC_API_KEY,
      temperature: config.temperature ?? 0,
      maxTokens: config.maxTokens ?? 8096,
      maxRetries: 2,
    });
  }

  getStructuredModel<T>(schema: ZodSchema<T>, config: LLMConfig = {}) {
    const model = this.getModel(config);
    return model.withStructuredOutput(schema) as unknown as import('@langchain/core/runnables').Runnable<unknown, T>;
  }
}
