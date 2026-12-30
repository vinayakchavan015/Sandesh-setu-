import React from 'react';
import type {RowData} from '../types';

export function parseAmountValue(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = String(raw)
    .replace(/[₹,\s]/g, '')
    .replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function formatINRPlain(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '';
  }
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function extractTemplateVariables(template: string): string[] {
  const regex = /\{\{\s*([^}]+?)\s*\}\}/g;
  const found = new Set<string>();
  let match: RegExpExecArray | null = null;
  while ((match = regex.exec(template)) !== null) {
    if (match[1]) {
      found.add(match[1].trim());
    }
  }
  return Array.from(found);
}

export function renderTemplateMessage(
  template: string,
  row: RowData,
  fallback: {phone?: string; name?: string; amount?: string} = {},
): string {
  const lookup = new Map<string, string>();
  for (const [key, value] of Object.entries(row)) {
    lookup.set(key.trim().toLowerCase(), value ?? '');
  }
  if (fallback.phone && !lookup.has('phone')) {
    lookup.set('phone', fallback.phone);
  }
  if (fallback.name && !lookup.has('name')) {
    lookup.set('name', fallback.name);
  }
  if (fallback.amount && !lookup.has('amount')) {
    lookup.set('amount', fallback.amount);
  }

  return template.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (full, rawKey: string) => {
    const key = rawKey.trim().toLowerCase();
    if (lookup.has(key)) {
      return lookup.get(key) ?? '';
    }
    if (key === 'phone' && fallback.phone) return fallback.phone;
    if (key === 'name' && fallback.name) return fallback.name;
    if ((key === 'amount' || key === 'arrears') && fallback.amount) return fallback.amount;
    return full;
  });
}

export function guessColumnByKeywords(columns: string[], keywords: string[]): string {
  const normalized = columns.map((col) => ({
    raw: col,
    low: col.trim().toLowerCase(),
  }));

  for (const kw of keywords) {
    const exact = normalized.find((item) => item.low === kw);
    if (exact) return exact.raw;
  }

  for (const kw of keywords) {
    const partial = normalized.find((item) => item.low.includes(kw));
    if (partial) return partial.raw;
  }

  return '';
}

export function autoDetectColumns(columns: string[]) {
  const phoneColumn =
    guessColumnByKeywords(columns, [
      'mobile number',
      'mobile no',
      'mobile',
      'phone number',
      'phone',
      'whatsapp',
      'contact',
      'mob',
      'cell',
      'मोबाईल',
      'फोन',
      'संपर्क',
    ]) || columns[0] || '';

  const nameColumn = guessColumnByKeywords(columns, [
    'consumer name',
    'customer name',
    'name of customer',
    'name of consumer',
    'client name',
    'party name',
    'name',
    'ग्राहकाचे नाव',
    'ग्राहक नाव',
    'नाव',
  ]);

  const amountColumn = guessColumnByKeywords(columns, [
    'arrears',
    'pending amount',
    'due amount',
    'balance',
    'outstanding',
    'bill amount',
    'amount',
    'dues',
    'थकबाकी',
    'रक्कम',
    'बाकी',
  ]);

  return {phoneColumn, nameColumn, amountColumn};
}

/**
 * Safely renders WhatsApp inline formatting (*bold*, _italic_, ~strike~, `mono`)
 * into React elements without using dangerouslySetInnerHTML.
 */
export function renderWhatsAppFormattedText(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];

  lines.forEach((line, lineIndex) => {
    nodes.push(...parseWhatsAppLine(line, `l-${lineIndex}`));
    if (lineIndex < lines.length - 1) {
      nodes.push(React.createElement('br', {key: `br-${lineIndex}`}));
    }
  });

  return nodes;
}

function parseWhatsAppLine(line: string, keyPrefix: string): React.ReactNode[] {
  const pattern = /(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|`[^`\n]+`)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = null;
  let tokenIdx = 0;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    const inner = token.slice(1, -1);
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (token.startsWith('*')) {
      parts.push(React.createElement('strong', {key, className: 'font-semibold'}, inner));
    } else if (token.startsWith('_')) {
      parts.push(React.createElement('em', {key, className: 'italic'}, inner));
    } else if (token.startsWith('~')) {
      parts.push(React.createElement('del', {key, className: 'line-through opacity-80'}, inner));
    } else if (token.startsWith('`')) {
      parts.push(
        React.createElement(
          'code',
          {key, className: 'font-mono text-[12px] bg-black/5 px-1 py-0.5 rounded'},
          inner,
        ),
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}
