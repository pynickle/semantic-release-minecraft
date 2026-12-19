import axios from 'axios';

export const USER_AGENT =
  'pynickle/semantic-release-minecraft (https://github.com/pynickle/semantic-release-minecraft)';

export const DEFAULT_METADATA_TIMEOUT_MS = 30_000;
export const DEFAULT_UPLOAD_TIMEOUT_MS = 120_000;

const TRANSIENT_HTTP_STATUSES = new Set([429, 500, 502, 503, 504]);
const TRANSIENT_NETWORK_CODES = new Set([
  'ECONNRESET',
  'ETIMEDOUT',
  'ECONNABORTED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EPIPE',
  'ERR_NETWORK',
]);

export interface RetryLogger {
  warn?: (message: string) => void;
  log?: (message: string) => void;
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  label?: string;
  logger?: RetryLogger;
  sleep?: (ms: number) => Promise<void>;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isTransientError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }

  if (error.response) {
    return TRANSIENT_HTTP_STATUSES.has(error.response.status);
  }

  return Boolean(error.code && TRANSIENT_NETWORK_CODES.has(error.code));
}

function getRetryDelayMs(
  error: unknown,
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number
): number {
  if (axios.isAxiosError(error) && error.response?.status === 429) {
    const retryAfterHeader = error.response.headers?.['retry-after'];
    if (retryAfterHeader !== undefined) {
      const trimmed = String(retryAfterHeader).trim();
      if (trimmed.length > 0) {
        const seconds = Number(trimmed);
        if (Number.isFinite(seconds) && seconds >= 0) {
          return Math.min(seconds * 1000, maxDelayMs);
        }
      }
    }
  }

  return Math.min(baseDelayMs * 2 ** attempt, maxDelayMs);
}

export async function requestWithRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 2,
    baseDelayMs = 1000,
    maxDelayMs = 15_000,
    label = 'HTTP request',
    logger,
    sleep = defaultSleep,
  } = options;

  let attempt = 0;

  while (true) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= maxRetries || !isTransientError(error)) {
        throw error;
      }

      const delayMs = getRetryDelayMs(error, attempt, baseDelayMs, maxDelayMs);
      attempt += 1;
      const message = `${label} failed with transient error, retrying (${attempt}/${maxRetries}) in ${delayMs}ms...`;
      if (logger?.warn) {
        logger.warn(message);
      } else {
        logger?.log?.(message);
      }
      await sleep(delayMs);
    }
  }
}
