export type VerificationStatus =
  | 'VERIFIED'
  | 'CALCULATION_OK'
  | 'PARTIAL'
  | 'PRECISION_LIMITED'
  | 'UNVERIFIED'
  | 'FAILED'
  | string;

export type ResultKind =
  | 'number'
  | 'bigint'
  | 'decimal'
  | 'rational'
  | 'text'
  | 'boolean'
  | 'list'
  | 'table'
  | 'roots'
  | 'quantity'
  | 'interval'
  | 'object'
  | 'null';

export interface ZCalcResultValue {
  kind: ResultKind;
  /** JSON-safe value. BigInt and Decimal values are represented as strings. */
  value: unknown;
  formatted: string;
  unit: string | null;
  exact?: unknown;
  approximation?: number;
}

export interface ZCalcVerification {
  status: VerificationStatus;
  method?: string;
  reason?: string;
  [key: string]: unknown;
}

export interface ZCalcResult {
  /** True means the solver completed; inspect verification.status separately. */
  success: true;
  input: string;
  result: ZCalcResultValue;
  verification: ZCalcVerification;
  warnings: unknown[];
  assumptions: unknown[];
  metadata: { engine: 'Z-CALC'; version: string };
  steps?: string[];
  explanation?: unknown;
  intent?: unknown;
}

export interface ZCalcRateLimit {
  maxRequests: number;
  windowMs: number;
}

export interface ZCalcOptions {
  language?: 'auto' | 'id' | 'en';
  verification?: boolean;
  /** In-memory concurrent sessions; never persisted by the headless API. */
  maxSessions?: number;
  /** Idle session expiry, 1 second to 30 days. Expiry runs on subsequent API access. */
  sessionTtlMs?: number;
  /** Per-instance Z-CALC config overrides, including precision, limits, and features. */
  config?: Record<string, unknown>;
  /** Optional fixed-window per-session request limit. Disabled by default. */
  rateLimit?: ZCalcRateLimit;
  /** The library only supports headless mode. Passing false is rejected. */
  headless?: true;
}

export interface ZCalcExecuteOptions {
  /** Namespace by platform/tenant, e.g. "telegram:tenant-1:chat-42". */
  sessionId?: string;
  explain?: boolean;
}

export interface ZCalcSession {
  readonly id: string;
  execute(input: string, options?: Omit<ZCalcExecuteOptions, 'sessionId'>): ZCalcResult;
  leastSquares(A: number[][], b: number[]): { solution: number[]; residualNorm: number };
  svd(A: number[][]): { U: number[][]; S: number[]; V: number[][]; rank: number; conditionNumber: number };
  measure(expression: string): { value: number; uncertainty: number };
  certificate(input: string, options?: ZCalcExecuteOptions): Record<string, unknown>;
  getLanguage(): 'id' | 'en';
  setLanguage(language: 'id' | 'en'): 'id' | 'en';
  setAngleMode(mode: 'deg' | 'rad'): 'deg' | 'rad';
  clear(): boolean;
}

export interface ZCalc {
  execute(input: string, options?: ZCalcExecuteOptions): ZCalcResult;
  createSession(sessionId: string): ZCalcSession;
  setLanguage(language: 'id' | 'en', options?: Pick<ZCalcExecuteOptions, 'sessionId'>): 'id' | 'en';
  setAngleMode(mode: 'deg' | 'rad', options?: Pick<ZCalcExecuteOptions, 'sessionId'>): 'deg' | 'rad';
  getLanguage(options?: Pick<ZCalcExecuteOptions, 'sessionId'>): 'id' | 'en';
  clearSession(sessionId: string): boolean;
  hasSession(sessionId: string): boolean;
  clearAllSessions(): void;
  modules(): Array<{ name: string; file: string; description: string }>;
  close(): void;
  readonly sessionCount: number;
  readonly version: string;
  readonly headless: true;
}

export declare class ZCalcError extends Error {
  hint: string;
  isZ: boolean;
}

export declare function createZCalc(options?: ZCalcOptions): ZCalc;
