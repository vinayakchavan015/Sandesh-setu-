export function cleanPhoneDigits(raw: string): string {
  return String(raw || '').replace(/\D/g, '');
}

export function normalizePhoneNumber(
  raw: string,
  countryCode = '+91',
): {normalized: string; isValid: boolean} {
  const digits = cleanPhoneDigits(raw);
  const ccDigits = cleanPhoneDigits(countryCode) || '91';

  if (!digits) {
    return {normalized: '', isValid: false};
  }

  // Indian standard 10-digit mobile number starting with 6-9
  if (ccDigits === '91') {
    if (digits.length === 10 && /^[6-9]/.test(digits)) {
      return {normalized: `91${digits}`, isValid: true};
    }
    if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
      return {normalized: `91${digits.slice(1)}`, isValid: true};
    }
    if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
      return {normalized: digits, isValid: true};
    }
    return {normalized: digits, isValid: false};
  }

  // Generic international E.164 validation
  if (digits.length >= 7 && digits.length <= 15) {
    if (digits.startsWith(ccDigits)) {
      return {normalized: digits, isValid: true};
    }
    if (digits.length <= 11) {
      return {normalized: `${ccDigits}${digits.replace(/^0+/, '')}`, isValid: true};
    }
    return {normalized: digits, isValid: true};
  }

  return {normalized: digits, isValid: false};
}

export function formatPhoneDisplay(normalized: string, countryCode = '+91'): string {
  const digits = cleanPhoneDigits(normalized);
  const ccDigits = cleanPhoneDigits(countryCode) || '91';
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits.startsWith(ccDigits)) {
    return `+${ccDigits} ${digits.slice(ccDigits.length)}`;
  }
  return digits ? `+${digits}` : '—';
}

export function buildWhatsAppLink(normalizedPhone: string, message: string): string {
  const digits = cleanPhoneDigits(normalizedPhone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildSmsLink(normalizedPhone: string, message: string): string {
  const digits = cleanPhoneDigits(normalizedPhone);
  const plainText = message.replace(/[*_~`]/g, '');
  return `sms:+${digits}?body=${encodeURIComponent(plainText)}`;
}

export function buildCallLink(normalizedPhone: string): string {
  const digits = cleanPhoneDigits(normalizedPhone);
  return `tel:+${digits}`;
}

export function parseManualPhoneLines(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}
