

import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { Runnable } from '@langchain/core/runnables';
import type { ZodSchema } from 'zod';

// Configuration for an LLM request

export interface LLMConfig {
  
  temperature?: number;
  
  maxTokens?: number;
  
  modelOverride?: string;
}

// Provider interface (Dependency Inversion)

export interface ILLMProvider {
  
  getModel(config?: LLMConfig): BaseChatModel;

  
  getStructuredModel<T>(schema: ZodSchema<T>, config?: LLMConfig): Runnable<unknown, T>;

  
  readonly providerName: string;

  
  readonly defaultModel: string;
}
