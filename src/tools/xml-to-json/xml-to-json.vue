<script setup lang="ts">
import { isValidXML } from '../xml-formatter/xml-formatter.service';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';
import type { UseValidationRule } from '@/composable/validation';

function xmlElementToCompactJson(el: Element): unknown {
  const result = Object.create(null) as Record<string, unknown>;

  if (el.attributes.length > 0) {
    const attrs = Object.create(null) as Record<string, string>;
    for (let i = 0; i < el.attributes.length; i += 1) {
      const attr = el.attributes[i];
      attrs[attr.name] = attr.value;
    }
    result._attributes = attrs;
  }

  const textParts: string[] = [];
  const cdataParts: string[] = [];
  const commentParts: string[] = [];

  for (let i = 0; i < el.childNodes.length; i += 1) {
    const node = el.childNodes[i];
    if (node.nodeType === 1) {
      const childEl = node as Element;
      const key = childEl.tagName;
      const val = xmlElementToCompactJson(childEl);
      if (Object.prototype.hasOwnProperty.call(result, key)) {
        const existing = result[key];
        if (Array.isArray(existing)) {
          existing.push(val);
        }
        else {
          result[key] = [existing, val];
        }
      }
      else {
        result[key] = val;
      }
    }
    else if (node.nodeType === 3) {
      const text = (node.nodeValue ?? '').trim();
      if (text) {
        textParts.push(text);
      }
    }
    else if (node.nodeType === 4) {
      cdataParts.push(node.nodeValue ?? '');
    }
    else if (node.nodeType === 8) {
      commentParts.push(node.nodeValue ?? '');
    }
  }

  if (textParts.length === 1) {
    result._text = textParts[0];
  }
  else if (textParts.length > 1) {
    result._text = textParts;
  }

  if (cdataParts.length === 1) {
    result._cdata = cdataParts[0];
  }
  else if (cdataParts.length > 1) {
    result._cdata = cdataParts;
  }

  if (commentParts.length === 1) {
    result._comment = commentParts[0];
  }
  else if (commentParts.length > 1) {
    result._comment = commentParts;
  }

  return result;
}

function convertXmlToJson(value: string): string {
  const trimmed = value.trim();
  if (trimmed === '') {
    return '';
  }
  if (!isValidXML(trimmed)) {
    throw new Error('Provided XML is not valid.');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, 'application/xml');
  if (doc.querySelector('parsererror') || !doc.documentElement) {
    throw new Error('Provided XML is not valid.');
  }

  const root = Object.create(null) as Record<string, unknown>;
  root[doc.documentElement.tagName] = xmlElementToCompactJson(doc.documentElement);
  return JSON.stringify(root, null, 2);
}

const defaultValue = '';
function transformer(value: string) {
  return withDefaultOnError(() => convertXmlToJson(value), '');
}

const rules: UseValidationRule<string>[] = [
  {
    validator: (v: string) => v.trim() === '' || isNotThrowing(() => convertXmlToJson(v)),
    message: 'Provided XML is not valid.',
  },
];
</script>

<template>
  <format-transformer
    input-label="Your XML content"
    :input-default="defaultValue"
    input-placeholder="Paste your XML content here..."
    output-label="Converted JSON"
    output-language="json"
    :transformer="transformer"
    :input-validation-rules="rules"
  />
</template>
