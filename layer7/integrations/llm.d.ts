import type { ZCalc } from '../../index';

export type LlmProvider = 'openai' | 'anthropic' | 'gemini';
export type CustomLlmProtocol = 'rest' | 'json-rpc' | 'websocket' | 'local' | 'custom';
export interface LlmToolCall { id?: string | null; name: string; args: { input: string }; }
export interface LlmToolResult { status: 'executed'; id: string | null; name: string; result: ReturnType<ZCalc['execute']>; }
export interface CustomLlmToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: {
    readonly type: 'object';
    readonly properties: { readonly input: { readonly type: 'string'; readonly description: string } };
    readonly required: readonly ['input'];
    readonly additionalProperties: false;
  };
}
export interface NormalizedCustomLlmToolCall {
  id?: string | null;
  name: string;
  args: unknown;
}
export interface CustomLlmAdapterOptions {
  calc: ZCalc;
  name?: string;
  description?: string;
  protocol?: CustomLlmProtocol;
  maxToolCalls?: number;
  /** Convert the neutral request envelope into the model's native REST/RPC/WebSocket/local format. */
  normalizeRequest?: (envelope: {
    protocol: CustomLlmProtocol;
    request: unknown;
    tools: readonly CustomLlmToolDefinition[];
    toolChoice: 'auto';
  }) => unknown;
  /** Extract calls from a provider response as [{ id?, name, args }]. */
  normalizeResponse: (response: unknown) => NormalizedCustomLlmToolCall[];
  /** Host-owned transport; may call REST, JSON-RPC, WebSocket, or a local inference runtime. */
  send?: (request: unknown, context: { protocol: CustomLlmProtocol }) => unknown | Promise<unknown>;
  /** Map executed Z-CALC results into the provider's tool-result format. */
  formatToolResults?: (results: LlmToolResult[], context: { protocol: CustomLlmProtocol; toolName: string }) => unknown | Promise<unknown>;
}
export interface CustomLlmAdapter {
  readonly protocol: CustomLlmProtocol;
  readonly name: string;
  readonly description: string;
  readonly toolDefinition: CustomLlmToolDefinition;
  createRequest(request: unknown): unknown;
  extractToolCalls(response: unknown): NormalizedCustomLlmToolCall[];
  execute(call: LlmToolCall, context: { sessionId: string }): LlmToolResult | { status: 'ignored'; id: string | null; name: string | null };
  executeResponse(response: unknown, context: { sessionId: string }): { results: LlmToolResult[]; toolCallsSeen: number; truncated: boolean };
  run(request: unknown, context: { sessionId: string }): Promise<{
    response: unknown;
    results: LlmToolResult[];
    toolCallsSeen: number;
    truncated: boolean;
    toolResults: unknown;
  }>;
}
export declare function createLlmToolBridge(options: {
  calc: ZCalc;
  name?: string;
  description?: string;
  maxToolCalls?: number;
}): {
  readonly name: string;
  readonly description: string;
  tools(provider: LlmProvider): unknown[];
  execute(call: LlmToolCall, context: { sessionId: string }): LlmToolResult | { status: 'ignored'; id: string | null; name: string | null };
  executeResponse(provider: LlmProvider, response: unknown, context: { sessionId: string }): { results: LlmToolResult[]; toolCallsSeen: number; truncated: boolean };
  extractToolCalls(provider: LlmProvider, response: unknown): LlmToolCall[];
};
export declare function createCustomLlmAdapter(options: CustomLlmAdapterOptions): CustomLlmAdapter;
export declare const createUniversalLlmAdapter: typeof createCustomLlmAdapter;
export declare function extractToolCalls(provider: LlmProvider, response: unknown): LlmToolCall[];
export declare function normalizeCall(provider: LlmProvider, raw: unknown): LlmToolCall;
export declare const DEFAULT_NAME: string;
export declare const DEFAULT_DESCRIPTION: string;
