export { getHeaders, convertArrayToCsv };

const DANGEROUS_CSV_LEADING_CHAR = /^[=+\-@\t\r]/;

function getHeaders({ array }: { array: Record<string, unknown>[] }): string[] {
  const headers = new Set<string>();

  array.forEach(item => Object.keys(item).forEach(key => headers.add(key)));

  return Array.from(headers);
}

function formatCsvCell(
  raw: string,
  {
    preventCsvInjection = false,
    isNumericLiteral = false,
  }: {
    preventCsvInjection?: boolean
    isNumericLiteral?: boolean
  } = {},
): string {
  const safeText = preventCsvInjection && !isNumericLiteral && DANGEROUS_CSV_LEADING_CHAR.test(raw)
    ? `'${raw}`
    : raw;

  if (/[,"\r\n]/.test(safeText)) {
    return `"${safeText.replace(/"/g, '""')}"`;
  }

  return safeText;
}

function serializeValue(
  value: unknown,
  { preventCsvInjection = false }: { preventCsvInjection?: boolean } = {},
): string {
  if (value === null) {
    return 'null';
  }

  if (value === undefined) {
    return '';
  }

  const isNumericLiteral = typeof value === 'number' && Number.isFinite(value);
  const valueAsString = typeof value === 'object' ? JSON.stringify(value) : String(value);

  return formatCsvCell(valueAsString, { preventCsvInjection, isNumericLiteral });
}

function convertArrayToCsv({
  array,
  preventCsvInjection = false,
}: {
  array: Record<string, unknown>[]
  preventCsvInjection?: boolean
}): string {
  if (array.length === 0) {
    return '';
  }

  const headers = getHeaders({ array });
  const headerRow = headers.map(header => formatCsvCell(header, { preventCsvInjection })).join(',');

  const rows = array.map(item =>
    headers
      .map((header) => {
        const value = Object.prototype.hasOwnProperty.call(item, header) ? item[header] : undefined;
        return serializeValue(value, { preventCsvInjection });
      })
      .join(','),
  );

  return [headerRow, ...rows].join('\n');
}
