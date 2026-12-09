import _ from 'lodash';

export { computeAverage, computeVariance, arrayToMarkdownTable };

function filterFiniteNumbers(data: unknown[]): number[] {
  return data.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
}

function computeAverage({ data }: { data: number[] }) {
  const validData = filterFiniteNumbers(data);
  if (validData.length === 0) {
    return 0;
  }

  return _.sum(validData) / validData.length;
}

function computeVariance({ data }: { data: number[] }) {
  const validData = filterFiniteNumbers(data);
  if (validData.length <= 1) {
    return 0;
  }

  const mean = computeAverage({ data: validData });
  const sumOfSquaredDiffs = validData.reduce((acc, value) => acc + (value - mean) ** 2, 0);

  return sumOfSquaredDiffs / (validData.length - 1);
}

function escapeMarkdownCell(value: unknown): string {
  return String(value ?? '')
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(/\|/g, '\\|');
}

function arrayToMarkdownTable({ data, headerMap = {} }: { data: Record<string, unknown>[]; headerMap?: Record<string, string> }) {
  if (!Array.isArray(data) || data.length === 0) {
    return '';
  }

  const headers = Object.keys(data[0]);
  const rows = data.map(obj => headers.map(key => obj[key]));

  const headerRow = `| ${headers.map(header => escapeMarkdownCell(headerMap[header] ?? header)).join(' | ')} |`;
  const separatorRow = `| ${headers.map(() => '---').join(' | ')} |`;
  const dataRows = rows.map(row => `| ${row.map(escapeMarkdownCell).join(' | ')} |`).join('\n');

  return `${headerRow}\n${separatorRow}\n${dataRows}`;
}
