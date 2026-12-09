import { type MaybeRef, get } from '@vueuse/core';

import yaml from 'yaml';

export { formatYaml };

function clampYamlIndent(value: number | null | undefined, fallback = 2): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
  return Math.min(10, Math.max(1, num));
}

function formatYaml({
  rawYaml,
  sortKeys = false,
  indentSize = 2,
}: {
  rawYaml: MaybeRef<string>
  sortKeys?: MaybeRef<boolean>
  indentSize?: MaybeRef<number | null | undefined>
}) {
  const raw = get(rawYaml);
  if (raw.trim() === '') {
    return '';
  }

  const parsedYaml = yaml.parse(raw, { merge: true });

  const formattedYAML = yaml.stringify(parsedYaml, {
    sortMapEntries: get(sortKeys),
    indent: clampYamlIndent(get(indentSize)),
  });

  return formattedYAML;
}
