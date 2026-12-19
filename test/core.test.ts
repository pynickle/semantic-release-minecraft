import { describe, expect, test } from 'bun:test';

import { AxiosError, AxiosHeaders } from 'axios';

import { PluginError, formatAxiosErrorDetail, throwAggregated } from '../src/errors.js';
import { USER_AGENT, requestWithRetry } from '../src/utils/http.js';
import {
  createTemplateContext,
  renderTemplate,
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

  test('formats Axios HTTP errors cleanly, truncates long bodies, and never leaks headers', () => {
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

    const longError = new AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { error: 'bad', description: 'x'.repeat(1000) },
      }
    );
    expect(formatAxiosErrorDetail(longError).length).toBeLessThan(600);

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
  test('renders both ${...} and <%= ... %> dotted paths and excludes env secrets', () => {
    const context = createTemplateContext(
      {
        env: { CURSEFORGE_TOKEN: 'super-secret' },
        nextRelease: { version: '1.2.3', name: 'v1.2.3' },
      },
      { loader: 'fabric', name: 'Fabric' }
    );

    expect(renderTemplate('[${ name } 26.2] ${ nextRelease.version }', context)).toBe(
      '[Fabric 26.2] 1.2.3'
    );
    expect(renderTemplate('<%= nextRelease.version %>+<%= loader %>', context)).toBe(
      '1.2.3+fabric'
    );
    expect(() => renderTemplate('${ env.CURSEFORGE_TOKEN }', context)).toThrow(PluginError);
  });

  test('rejects arbitrary JavaScript execution, malformed templates, and object interpolation', () => {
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

    const context = createTemplateContext({ nextRelease: { version: '1.0.0' } }, {});
    expect(() => renderTemplate('${ nextRelease }', context, 'display_name')).toThrow(
      /resolved to an object/
    );
  });

  test('reports missing template variables clearly', () => {
    const context = createTemplateContext(
      { nextRelease: { version: '1.0.0' } },
      { loader: 'fabric' }
    );

    expect(() => renderTemplate('${ loaderName }', context, 'display_name')).toThrow(/loaderName/);
  });
});

describe('HTTP retry helper', () => {
  test('defines an identifying User-Agent', () => {
    expect(USER_AGENT).toContain('semantic-release-minecraft');
  });

  test('retries transient 503, 429 (ignoring blank retry-after), and ECONNRESET network errors', async () => {
    const delays: number[] = [];
    const warnings: string[] = [];
    class ClassLogger {
      prefix = '[retry]';
      warn(msg: string) {
        warnings.push(`${this.prefix} ${msg}`);
      }
    }

    let attempts = 0;
    const result = await requestWithRetry(
      async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new AxiosError('socket hang up', 'ECONNRESET');
        }
        if (attempts === 2) {
          throw new AxiosError('Too Many Requests', 'ERR_BAD_REQUEST', undefined, undefined, {
            status: 429,
            statusText: 'Too Many Requests',
            headers: { 'retry-after': '   ' },
            config: { headers: new AxiosHeaders() },
            data: 'rate limited',
          });
        }
        if (attempts === 3) {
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
        maxRetries: 3,
        baseDelayMs: 100,
        logger: new ClassLogger(),
        sleep: async (ms) => {
          delays.push(ms);
        },
      }
    );

    expect(result).toBe('ok');
    expect(attempts).toBe(4);
    expect(delays).toEqual([100, 200, 1000]);
    expect(warnings).toHaveLength(3);
    expect(warnings[0]).toContain('[retry]');
  });

  test('throws after exhausting retries and does not retry non-transient 400 errors', async () => {
    let transientAttempts = 0;
    await expect(
      requestWithRetry(
        async () => {
          transientAttempts += 1;
          throw new AxiosError('timeout', 'ETIMEDOUT');
        },
        {
          maxRetries: 2,
          baseDelayMs: 10,
          sleep: async () => undefined,
        }
      )
    ).rejects.toThrow('timeout');
    expect(transientAttempts).toBe(3);

    let clientAttempts = 0;
    await expect(
      requestWithRetry(
        async () => {
          clientAttempts += 1;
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
    expect(clientAttempts).toBe(1);
  });
});
