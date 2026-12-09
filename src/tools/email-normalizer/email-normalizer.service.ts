import { normalizeEmail } from 'email-normalizer';
import { withDefaultOnError } from '@/utils/defaults';

const MICROSOFT_DOT_PRESERVING_DOMAIN_REGEX = /^(live|hotmail|outlook)\.[a-z]{2,}(\.[a-z]{2,})?$/i;

export function normalizeSingleEmail(rawEmail: string): string {
  const trimmed = rawEmail.trim();
  const normalized = normalizeEmail({ email: trimmed });

  const normalizedAtIdx = normalized.lastIndexOf('@');
  const rawAtIdx = trimmed.lastIndexOf('@');

  if (normalizedAtIdx === -1 || rawAtIdx === -1) {
    return normalized;
  }

  const domain = normalized.slice(normalizedAtIdx + 1);
  if (MICROSOFT_DOT_PRESERVING_DOMAIN_REGEX.test(domain)) {
    const rawLocal = trimmed.slice(0, rawAtIdx);
    const localWithoutSubaddress = rawLocal.split('+')[0].toLowerCase();
    if (
      !localWithoutSubaddress
      || localWithoutSubaddress.startsWith('.')
      || localWithoutSubaddress.endsWith('.')
      || localWithoutSubaddress.includes('..')
    ) {
      throw new Error('Invalid email address');
    }
    return `${localWithoutSubaddress}@${domain}`;
  }

  return normalized;
}

export function normalizeEmailList(rawEmails: string): string {
  if (!rawEmails) {
    return '';
  }

  return rawEmails
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(email => withDefaultOnError(() => normalizeSingleEmail(email), `Unable to parse email: ${email}`))
    .join('\n');
}
