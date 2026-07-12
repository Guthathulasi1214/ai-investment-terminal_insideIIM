

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import type { ZodSchema } from 'zod';
import type { ILLMProvider, LLMConfig } from '../types.js';
import { env } from '../../../config/env.js';

export class GeminiProvider implements ILLMProvider {
  readonly providerName = 'gemini';
  readonly defaultModel = 'gemini-2.5-flash';

  getModel(config: LLMConfig = {}) {
    return new ChatGoogleGenerativeAI({
      model: config.modelOverride ?? this.defaultModel,
      apiKey: env.GOOGLE_API_KEY!,
      temperature: config.temperature ?? 0,
      maxOutputTokens: config.maxTokens,
    });
  }

  getStructuredModel<T>(schema: ZodSchema<T>, config: LLMConfig = {}) {
    const model = this.getModel(config);
    return model.withStructuredOutput(schema) as unknown as import('@langchain/core/runnables').Runnable<unknown, T>;
  }
}
