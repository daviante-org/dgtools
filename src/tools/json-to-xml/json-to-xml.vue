<script setup lang="ts">
import JSON5 from 'json5';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';
import type { UseValidationRule } from '@/composable/validation';

function isXmlNameStartChar(cp: number): boolean {
  return (
    cp === 0x3A
    || (cp >= 0x41 && cp <= 0x5A)
    || cp === 0x5F
    || (cp >= 0x61 && cp <= 0x7A)
    || (cp >= 0xC0 && cp <= 0xD6)
    || (cp >= 0xD8 && cp <= 0xF6)
    || (cp >= 0xF8 && cp <= 0x2FF)
    || (cp >= 0x370 && cp <= 0x37D)
    || (cp >= 0x37F && cp <= 0x1FFF)
    || (cp >= 0x200C && cp <= 0x200D)
    || (cp >= 0x2070 && cp <= 0x218F)
    || (cp >= 0x2C00 && cp <= 0x2FEF)
    || (cp >= 0x3001 && cp <= 0xD7FF)
    || (cp >= 0xF900 && cp <= 0xFDCF)
    || (cp >= 0xFDF0 && cp <= 0xFFFD)
    || (cp >= 0x10000 && cp <= 0xEFFFF)
  );
}

function isXmlNameChar(cp: number): boolean {
  return (
    isXmlNameStartChar(cp)
    || cp === 0x2D
    || cp === 0x2E
    || (cp >= 0x30 && cp <= 0x39)
    || cp === 0xB7
    || (cp >= 0x0300 && cp <= 0x036F)
    || (cp >= 0x203F && cp <= 0x2040)
  );
}

function assertValidXmlName(name: string) {
  if (name.length === 0) {
    throw new Error('XML identifier cannot be empty.');
  }
  const codePoints = Array.from(name, ch => ch.codePointAt(0)!);
  if (!isXmlNameStartChar(codePoints[0]) || !codePoints.slice(1).every(isXmlNameChar)) {
    throw new Error(`Invalid XML identifier: "${name}"`);
  }
}

function escapeXmlText(val: unknown): string {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXmlAttr(val: unknown): string {
  return escapeXmlText(val)
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeXmlComment(comment: unknown): string {
  let text = String(comment);
  while (text.includes('--')) {
    text = text.replace(/--/g, '- -');
  }
  if (text.endsWith('-')) {
    text = `${text} `;
  }
  return text;
}

function sanitizeXmlCdata(cdata: unknown): string {
  return String(cdata).replace(/\]\]>/g, ']]]]><![CDATA[>');
}

function serializeAttributes(attrs: unknown): string {
  if (attrs === null || typeof attrs !== 'object' || Array.isArray(attrs)) {
    throw new Error('_attributes must be an object.');
  }
  const parts: string[] = [];
  for (const [key, val] of Object.entries(attrs as Record<string, unknown>)) {
    assertValidXmlName(key);
    if (val !== undefined && val !== null) {
      parts.push(` ${key}="${escapeXmlAttr(val)}"`);
    }
  }
  return parts.join('');
}

function serializeElement(name: string, value: unknown, depth: number): string {
  assertValidXmlName(name);
  const pad = '  '.repeat(depth);

  if (value === null || value === undefined) {
    return `${pad}<${name}/>`;
  }

  if (Array.isArray(value)) {
    return value.map(item => serializeElement(name, item, depth)).join('\n');
  }

  if (typeof value !== 'object') {
    return `${pad}<${name}>${escapeXmlText(value)}</${name}>`;
  }

  const obj = value as Record<string, unknown>;
  let attrStr = '';
  const innerLines: string[] = [];
  let inlineText = '';

  for (const [key, child] of Object.entries(obj)) {
    if (key === '_attributes') {
      attrStr = serializeAttributes(child);
    }
    else if (key === '_text') {
      const items = Array.isArray(child) ? child : [child];
      inlineText += items.map(escapeXmlText).join('');
    }
    else if (key === '_cdata') {
      const items = Array.isArray(child) ? child : [child];
      for (const c of items) {
        innerLines.push(`${pad}  <![CDATA[${sanitizeXmlCdata(c)}]]>`);
      }
    }
    else if (key === '_comment') {
      const items = Array.isArray(child) ? child : [child];
      for (const c of items) {
        innerLines.push(`${pad}  <!--${sanitizeXmlComment(c)}-->`);
      }
    }
    else if (key === '_declaration' || key === '_instruction') {
      continue;
    }
    else {
      innerLines.push(serializeElement(key, child, depth + 1));
    }
  }

  if (innerLines.length === 0 && inlineText === '') {
    return `${pad}<${name}${attrStr}/>`;
  }
  if (innerLines.length === 0) {
    return `${pad}<${name}${attrStr}>${inlineText}</${name}>`;
  }
  if (inlineText !== '') {
    innerLines.unshift(`${pad}  ${inlineText}`);
  }
  return `${pad}<${name}${attrStr}>\n${innerLines.join('\n')}\n${pad}</${name}>`;
}

function convertJsonToXml(value: string): string {
  const trimmed = value.trim();
  if (trimmed === '') {
    return '';
  }
  const parsed = JSON5.parse(trimmed);
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('JSON root must be an object to convert to XML.');
  }

  const lines: string[] = [];
  for (const [key, child] of Object.entries(parsed as Record<string, unknown>)) {
    if (key === '_declaration') {
      const decl = child as Record<string, unknown>;
      const attrs = decl && typeof decl === 'object' && decl._attributes
        ? serializeAttributes(decl._attributes)
        : ' version="1.0" encoding="utf-8"';
      lines.push(`<?xml${attrs}?>`);
    }
    else if (key === '_comment') {
      const items = Array.isArray(child) ? child : [child];
      for (const c of items) {
        lines.push(`<!--${sanitizeXmlComment(c)}-->`);
      }
    }
    else {
      lines.push(serializeElement(key, child, 0));
    }
  }

  return lines.join('\n');
}

const defaultValue = '';
function transformer(value: string) {
  return withDefaultOnError(() => convertJsonToXml(value), '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: (v: string) => v.trim() === '' || isNotThrowing(() => convertJsonToXml(v)),
    message: 'Provided JSON is not valid or cannot be converted to XML.',
  },
];
</script>

<template>
  <format-transformer
    input-label="Your JSON content"
    :input-default="defaultValue"
    input-placeholder="Paste your JSON content here..."
    output-label="Converted XML"
    output-language="xml"
    :transformer="transformer"
    :input-validation-rules="rules"
  />
</template>
