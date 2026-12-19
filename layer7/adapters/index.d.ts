import type { ZCalc, ZCalcResult } from '../../index';

export interface AdapterMessage {
  tenantId: string;
  userId: string;
  conversationId: string;
  /** Optional logical conversation scope, e.g. a Telegram forum topic. */
  sessionContextId?: string | null;
  messageId: string | null;
  text: string;
}

export interface PlatformAdapter {
  readonly name: string;
  normalize(payload: unknown): AdapterMessage | null;
  normalizeMany?(payload: unknown, options?: { limit?: number }): AdapterMessage[];
  send?: ((message: AdapterMessage, text: string, metadata: { platform: string; sessionId: string; messageId: string | null; command: boolean }) => void | Promise<void>) | null;
}

export interface AdapterBridgeOptions {
  calc: ZCalc;
  adapters?: PlatformAdapter[];
  sessionScope?: 'user' | 'conversation' | 'user-conversation';
  maxMessageBytes?: number;
  maxReplyChars?: number;
  /** Deduplicate provider retries with a bounded per-process cache. Enabled by default. */
  deduplicate?: boolean;
  /** Cache lifetime in milliseconds (1,000–86,400,000; default 300,000). */
  dedupTtlMs?: number;
  /** Maximum number of cached messages (1–100,000; default 5,000). */
  maxDedupEntries?: number;
  /** Maximum normalized messages handled by handleBatch (1–500; default 50). */
  maxBatchMessages?: number;
}

export interface AdapterHandleResult {
  status: 'ignored' | 'invalid_message' | 'rejected' | 'delivery_failed' | 'replied' | 'processed' | 'duplicate' | 'duplicate_inflight' | 'replayed';
  platform: string;
  sessionId?: string;
  reply?: string;
  duplicate?: boolean;
  replayed?: boolean;
  result?: ZCalcResult | null;
  reason?: string;
  command?: boolean;
}

export interface AdapterBatchHandleResult {
  status: 'batch_processed' | 'invalid_message' | 'rejected';
  platform: string;
  total?: number;
  results: AdapterHandleResult[];
  reason?: string;
}

export declare function createAdapterBridge(options: AdapterBridgeOptions): {
  register(adapter: PlatformAdapter): string;
  handle(platform: string, payload: unknown): Promise<AdapterHandleResult>;
  /** Normalize and process all supported messages in one webhook payload. */
  handleBatch(platform: string, payload: unknown): Promise<AdapterBatchHandleResult>;
  platforms(): string[];
  help(): string;
};

export declare function createTelegramAdapter(options?: { sendMessage?: (chatId: string, text: string, options?: Record<string, unknown>) => void | Promise<void>; tenantId?: string }): PlatformAdapter;
export declare function createDiscordAdapter(options?: { sendMessage?: (channelId: string, text: string, options?: Record<string, unknown>) => void | Promise<void>; tenantId?: string }): PlatformAdapter;
export declare function createWhatsAppAdapter(options?: { sendText?: (recipient: string, text: string, options?: { phoneNumberId: string }) => void | Promise<void> }): PlatformAdapter;
export declare function createWebAdapter(options?: { sendReply?: (reply: { tenantId: string; userId: string; conversationId: string; messageId: string | null; text: string; sessionId: string }) => void | Promise<void> }): PlatformAdapter;
export declare function buildSessionId(platform: string, message: AdapterMessage, scope?: 'user' | 'conversation' | 'user-conversation'): string;
export declare function parseCommand(text: string): { command: string; args: string[] } | null;
export declare const HELP_TEXT: string;
