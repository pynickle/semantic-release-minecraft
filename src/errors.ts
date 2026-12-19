import axios from 'axios';

export type PluginErrorCode =
  | 'EINVALIDCONFIG'
  | 'EMISSINGTOKEN'
  | 'EMISSINGPROJECTID'
  | 'EINVALIDTEMPLATE'
  | 'EMISSINGTEMPLATEVAR'
  | 'ECURSEFORGEAUTH'
  | 'ECURSEFORGEPROJECT'
  | 'ECURSEFORGEVERSION'
  | 'ECURSEFORGEUPLOAD'
  | 'EMODRINTHAUTH'
  | 'EMODRINTHPROJECT'
  | 'EMODRINTHVERSION'
  | 'EMODRINTHDEPENDENCY'
  | 'EMODRINTHUPLOAD'
  | 'ENOFILES'
  | 'EMULTIPLEFILESNOPRIMARY'
  | 'EMULTIPLEPRIMARYFILES'
  | 'ENOPRIMARYFILE'
  | 'EPUBLISHFAILED';

const MAX_RESPONSE_BODY_LENGTH = 500;

export class PluginError extends Error {
  readonly semanticRelease = true;
  readonly code: PluginErrorCode;
  readonly details?: string;

  constructor(code: PluginErrorCode, message: string, details?: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'PluginError';
    this.code = code;
    this.details = details;
  }
}

export function throwAggregated(errors: Error[], summary?: string): never {
  if (errors.length === 1) {
    throw errors[0];
  }
  throw new AggregateError(errors, summary ?? `${errors.length} errors occurred`);
}

function serializeResponseData(data: unknown): string | undefined {
  if (data == null) return undefined;

  if (typeof data === 'string') {
    const trimmed = data.trim();
    if (!trimmed) return undefined;
    return trimmed.length > MAX_RESPONSE_BODY_LENGTH
      ? `${trimmed.slice(0, MAX_RESPONSE_BODY_LENGTH)}...`
      : trimmed;
  }

  if (typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (typeof record.error === 'string' && typeof record.description === 'string') {
      return `${record.error}: ${record.description}`;
    }
    if (typeof record.error === 'string') {
      return record.error;
    }
    if (typeof record.message === 'string') {
      return record.message;
    }
    try {
      const json = JSON.stringify(data);
      return json.length > MAX_RESPONSE_BODY_LENGTH
        ? `${json.slice(0, MAX_RESPONSE_BODY_LENGTH)}...`
        : json;
    } catch {
      return '[unserializable response body]';
    }
  }

  return String(data);
}

export function formatHttpStatusDetail(
  status: number,
  statusText: string | undefined,
  data: unknown
): string {
  const statusPart = statusText ? `HTTP ${status} ${statusText}` : `HTTP ${status}`;
  const body = serializeResponseData(data);
  return body ? `${statusPart} - ${body}` : statusPart;
}

export function formatAxiosErrorDetail(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return formatHttpStatusDetail(
        error.response.status,
        error.response.statusText,
        error.response.data
      );
    }
    const code = error.code ?? 'NETWORK_ERROR';
    return `${code}: ${error.message}`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}
