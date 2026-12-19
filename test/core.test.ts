import { describe, expect, test } from 'bun:test';

import { AxiosError, AxiosHeaders } from 'axios';

import { PluginError, formatAxiosErrorDetail, throwAggregated } from '../src/errors.js';
import { USER_AGENT, requestWithRetry } from '../src/utils/http.js';
import {
  createTemplateContext,
  renderTemplate,
  resolveAndRenderTemplate,
  resolveAndRenderTemplates,
  validateTemplateSyntax,
} from '../src/utils/template.js';

describe('PluginError and error formatting', () => {
  test('marks PluginError for semantic-release fail hooks with code and details', () => {
    const error = new PluginError('EINVALIDCONFIG', 'Invalid config', 'Fix field X');

    expect(error).toBeInstanceOf(Error);
    expect(error.semanticRelease).toBe(true);
    expect(error.code).toBe('EINVALIDCONFIG');
    expect(error.message).toBe('Invalid config');
    expect(error.details).toBe('Fix field X');
  });

  test('throwAggregated throws single error directly and wraps multiple in AggregateError', () => {
    const first = new PluginError('EINVALIDCONFIG', 'First');
    const second = new PluginError('EMISSINGTOKEN', 'Second');

    expect(() => throwAggregated([first])).toThrow(first);

    try {
      throwAggregated([first, second], 'Multiple validation errors');
      expect.unreachable('Expected AggregateError to be thrown');
    } catch (caught) {
      expect(caught).toBeInstanceOf(AggregateError);
      expect((caught as AggregateError).errors).toEqual([first, second]);
    }
  });

  test('formats Axios HTTP errors cleanly without leaking headers', () => {
    const modrinthError = new AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      { headers: new AxiosHeaders({ Authorization: 'secret-token' }) },
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: new AxiosHeaders({ Authorization: 'secret-token' }) },
        data: { error: 'invalid_input', description: 'Invalid game version: 99.9' },
      }
    );

    const formatted = formatAxiosErrorDetail(modrinthError);
    expect(formatted).toContain('HTTP 400');
    expect(formatted).toContain('invalid_input');
    expect(formatted).toContain('Invalid game version: 99.9');
    expect(formatted).not.toContain('secret-token');

    const objectError = new AxiosError(
      'Request failed with status code 422',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 422,
        statusText: 'Unprocessable Entity',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { errorCode: 1001, errorMessage: 'Duplicate file' },
      }
    );

    expect(formatAxiosErrorDetail(objectError)).toContain('Duplicate file');
    expect(formatAxiosErrorDetail(objectError)).not.toContain('[object Object]');
  });
});

describe('safe template engine', () => {
  test('renders both ${...} and <%= ... %> dotted paths', () => {
    const context = createTemplateContext(
      { nextRelease: { version: '1.2.3', name: 'v1.2.3' } },
      { loader: 'fabric', name: 'Fabric' }
    );

    expect(renderTemplate('[${ name } 26.2] ${ nextRelease.version }', context)).toBe(
      '[Fabric 26.2] 1.2.3'
    );
    expect(renderTemplate('<%= nextRelease.version %>+<%= loader %>', context)).toBe(
      '1.2.3+fabric'
    );
  });

  test('rejects arbitrary JavaScript execution and malformed templates', () => {
    expect(() => validateTemplateSyntax('${ process.exit(1) }', 'display_name')).toThrow(
      PluginError
    );
    expect(() => validateTemplateSyntax('<% process.exit(1) %>', 'display_name')).toThrow(
      PluginError
    );
    expect(() => validateTemplateSyntax('${ unclosed', 'display_name')).toThrow(PluginError);
    expect(() => validateTemplateSyntax('<%= unclosed', 'display_name')).toThrow(PluginError);
    expect(() => validateTemplateSyntax('${ __proto__.polluted }', 'display_name')).toThrow(
      PluginError
    );
  });

  test('reports missing template variables clearly', () => {
    const context = createTemplateContext(
      { nextRelease: { version: '1.0.0' } },
      { loader: 'fabric' }
    );

    expect(() => renderTemplate('${ loaderName }', context, 'display_name')).toThrow(/loaderName/);
  });

  test('resolves first non-empty template source while preserving empty-array override', () => {
    expect(resolveAndRenderTemplate(['', 'fallback'], {})).toBe('fallback');
    expect(resolveAndRenderTemplates([[], ['fallback']], {})).toEqual([]);
    expect(resolveAndRenderTemplates([undefined, ['<%= value %>']], { value: 'rendered' })).toEqual(
      ['rendered']
    );
  });
});

describe('HTTP retry helper', () => {
  test('defines an identifying User-Agent', () => {
    expect(USER_AGENT).toContain('semantic-release-minecraft');
  });

  test('retries transient 503 and 429 failures and succeeds when recovered', async () => {
    const delays: number[] = [];
    let attempts = 0;

    const result = await requestWithRetry(
      async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new AxiosError('Service Unavailable', 'ERR_BAD_RESPONSE', undefined, undefined, {
            status: 503,
            statusText: 'Service Unavailable',
            headers: {},
            config: { headers: new AxiosHeaders() },
            data: 'temporarily down',
          });
        }
        if (attempts === 2) {
          throw new AxiosError('Too Many Requests', 'ERR_BAD_REQUEST', undefined, undefined, {
            status: 429,
            statusText: 'Too Many Requests',
            headers: { 'retry-after': '1' },
            config: { headers: new AxiosHeaders() },
            data: 'rate limited',
          });
        }
        return 'ok';
      },
      {
        maxRetries: 2,
        baseDelayMs: 100,
        sleep: async (ms) => {
          delays.push(ms);
        },
      }
    );

    expect(result).toBe('ok');
    expect(attempts).toBe(3);
    expect(delays).toEqual([100, 1000]);
  });

  test('does not retry non-transient 400 errors', async () => {
    let attempts = 0;

    await expect(
      requestWithRetry(
        async () => {
          attempts += 1;
          throw new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
            status: 400,
            statusText: 'Bad Request',
            headers: {},
            config: { headers: new AxiosHeaders() },
            data: { error: 'bad_request' },
          });
        },
        {
          maxRetries: 2,
          sleep: async () => undefined,
        }
      )
    ).rejects.toThrow('Bad Request');

    expect(attempts).toBe(1);
  });
});
