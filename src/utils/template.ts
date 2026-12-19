import type { Strategy } from '../definitions/plugin-config.js';
import { PluginError } from '../errors.js';
import { toArray } from './utils.js';

export type TemplateContext = Record<string, unknown>;

type OptionalSource<T> = T | null | undefined;

const IDENTIFIER_PATH_REGEX = /^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*$/;
const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);

interface TemplateToken {
  raw: string;
  path: string;
  start: number;
  end: number;
}

function findFirstSource<T>(sources: Array<OptionalSource<T>>): T | undefined {
  return sources.find((source): source is T => Boolean(source));
}

function parseTemplateTokens(template: string, fieldName?: string): TemplateToken[] {
  const location = fieldName ? ` in "${fieldName}"` : '';
  const tokens: TemplateToken[] = [];
  let cursor = 0;

  while (cursor < template.length) {
    const dollarStart = template.indexOf('${', cursor);
    const ejsStart = template.indexOf('<%', cursor);

    if (dollarStart === -1 && ejsStart === -1) {
      break;
    }

    const useDollar = dollarStart !== -1 && (ejsStart === -1 || dollarStart < ejsStart);

    if (useDollar) {
      const closeIndex = template.indexOf('}', dollarStart + 2);
      if (closeIndex === -1) {
        throw new PluginError(
          'EINVALIDTEMPLATE',
          `Unclosed template expression "\${..."${location}.`,
          `Template: ${template}`
        );
      }

      const raw = template.slice(dollarStart, closeIndex + 1);
      const expr = template.slice(dollarStart + 2, closeIndex).trim();
      validateExpressionPath(expr, raw, template, location);
      tokens.push({ raw, path: expr, start: dollarStart, end: closeIndex + 1 });
      cursor = closeIndex + 1;
    } else {
      if (!template.startsWith('<%=', ejsStart)) {
        throw new PluginError(
          'EINVALIDTEMPLATE',
          `Unsupported template tag "<%"${location}. Only "\${path}" and "<%= path %>" interpolations are supported.`,
          `Template: ${template}`
        );
      }

      const closeIndex = template.indexOf('%>', ejsStart + 3);
      if (closeIndex === -1) {
        throw new PluginError(
          'EINVALIDTEMPLATE',
          `Unclosed template expression "<%=..."${location}.`,
          `Template: ${template}`
        );
      }

      const raw = template.slice(ejsStart, closeIndex + 2);
      const expr = template.slice(ejsStart + 3, closeIndex).trim();
      validateExpressionPath(expr, raw, template, location);
      tokens.push({ raw, path: expr, start: ejsStart, end: closeIndex + 2 });
      cursor = closeIndex + 2;
    }
  }

  return tokens;
}

function validateExpressionPath(
  expr: string,
  raw: string,
  template: string,
  location: string
): void {
  if (!IDENTIFIER_PATH_REGEX.test(expr)) {
    throw new PluginError(
      'EINVALIDTEMPLATE',
      `Invalid template expression "${raw}"${location}. Only property paths (e.g. "\${loader}" or "\${nextRelease.version}") are allowed.`,
      `Template: ${template}`
    );
  }

  const segments = expr.split('.');
  for (const segment of segments) {
    if (FORBIDDEN_SEGMENTS.has(segment)) {
      throw new PluginError(
        'EINVALIDTEMPLATE',
        `Forbidden property segment "${segment}" in template expression "${raw}"${location}.`,
        `Template: ${template}`
      );
    }
  }
}

function lookupPath(context: TemplateContext, path: string): unknown {
  const segments = path.split('.');
  let current: unknown = context;

  for (const segment of segments) {
    if (current == null || typeof current !== 'object') {
      return undefined;
    }
    if (!Object.hasOwn(current, segment)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }

  return current;
}

/**
 * Merges strategy fields over release context while excluding `env` to prevent accidental secret interpolation.
 */
export function createTemplateContext(context: object, strategy: Strategy): TemplateContext {
  const { env: _env, ...safeContext } = context as Record<string, unknown>;
  return { ...safeContext, ...strategy };
}

/**
 * Validates template syntax and returns all referenced variable paths.
 */
export function validateTemplateSyntax(template: string, fieldName?: string): string[] {
  return parseTemplateTokens(template, fieldName).map((token) => token.path);
}

/**
 * Safely renders a single template string using dotted property path lookup.
 */
export function renderTemplate(
  template: string,
  context: TemplateContext,
  fieldName?: string
): string {
  const tokens = parseTemplateTokens(template, fieldName);
  if (tokens.length === 0) return template;

  const location = fieldName ? ` in "${fieldName}"` : '';
  let output = '';
  let lastIndex = 0;

  for (const token of tokens) {
    output += template.slice(lastIndex, token.start);
    const value = lookupPath(context, token.path);
    if (value === undefined || value === null) {
      throw new PluginError(
        'EMISSINGTEMPLATEVAR',
        `Template variable "${token.path}" is undefined${location}.`,
        `Template: ${template}\nMake sure "${token.path}" is defined in your strategy or semantic-release context.`
      );
    }
    if (typeof value === 'object') {
      throw new PluginError(
        'EINVALIDTEMPLATE',
        `Template variable "${token.path}" resolved to an object instead of a primitive value${location}.`,
        `Template: ${template}\nReference a nested primitive property instead (e.g. "\${nextRelease.version}").`
      );
    }
    output += String(value);
    lastIndex = token.end;
  }

  output += template.slice(lastIndex);
  return output;
}

/**
 * Renders one or more template strings sequentially.
 */
export function renderTemplates(
  templates: string | string[],
  context: TemplateContext,
  fieldName?: string
): string[] {
  return toArray(templates).map((tpl) => renderTemplate(tpl, context, fieldName));
}

/**
 * Resolves the first non-empty template from multiple sources and renders it.
 */
export function resolveAndRenderTemplate(
  sources: Array<OptionalSource<string>>,
  context: TemplateContext,
  fieldName?: string
): string | undefined {
  const source = findFirstSource(sources);
  if (!source) return undefined;

  return renderTemplate(source, context, fieldName);
}

/**
 * Resolves the first non-empty template (or array of templates) from multiple sources
 * and renders all templates sequentially.
 */
export function resolveAndRenderTemplates(
  sources: Array<OptionalSource<string | string[]>>,
  context: TemplateContext,
  fieldName?: string
): string[] | undefined {
  const source = findFirstSource(sources);
  if (!source) return undefined;

  return renderTemplates(source, context, fieldName);
}
