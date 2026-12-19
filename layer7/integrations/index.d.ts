export {
  createLlmToolBridge,
  createCustomLlmAdapter,
  createUniversalLlmAdapter,
  extractToolCalls,
  normalizeCall,
  DEFAULT_NAME,
  DEFAULT_DESCRIPTION,
} from './llm';

export type {
  LlmProvider,
  CustomLlmProtocol,
  LlmToolCall,
  LlmToolResult,
  CustomLlmToolDefinition,
  NormalizedCustomLlmToolCall,
  CustomLlmAdapterOptions,
  CustomLlmAdapter,
} from './llm';
