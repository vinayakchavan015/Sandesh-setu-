import * as XLSX from 'xlsx';
import type {CampaignRecord, ParsedSheetResult, RecipientRecord, RowData} from '../types';
import {buildSmsLink, buildWhatsAppLink} from './phone';
import {renderTemplateMessage} from './template';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isDateColumnHeader(header: string): boolean {
  const low = header.trim().toLowerCase();
  return (
    low.includes('date') ||
    low.includes('दिनांक') ||
    low.includes('तारीख') ||
    low.includes('due') ||
    low.includes('validity') ||
    low.includes('deadline')
  );
}

function isExcelDateFormat(fmt: string | number | undefined): boolean {
  if (typeof fmt !== 'string') return false;
  const cleaned = fmt.replace(/\[[^\]]*\]/g, '').replace(/"[^"]*"/g, '').trim();
  if (!cleaned || cleaned.toLowerCase() === 'general') return false;
  return /[dmy]/i.test(cleaned) && !/^[\s#0.,%E+\-]+$/.test(cleaned);
}

function formatExcelSerialDate(serial: number): string | null {
  const parsed = XLSX.SSF.parse_date_code(serial);
  if (!parsed || !parsed.y || !parsed.m || !parsed.d) return null;
  if (parsed.y < 1950 || parsed.y > 2150) return null;
  return `${pad2(parsed.d)}-${pad2(parsed.m)}-${parsed.y}`;
}

function formatDateObject(date: Date): string {
  // Excel JS Date objects produced by SheetJS can sit near midnight UTC/local;
  // round by adding 12h in UTC to avoid a -1 day shift across timezones like IST.
  const shifted = new Date(date.getTime() + 12 * 60 * 60 * 1000);
  return `${pad2(shifted.getUTCDate())}-${pad2(shifted.getUTCMonth() + 1)}-${shifted.getUTCFullYear()}`;
}

function normalizeDateString(raw: string): string {
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    return `${pad2(Number(isoMatch[3]))}-${pad2(Number(isoMatch[2]))}-${isoMatch[1]}`;
  }
  return trimmed;
}

function readCellValue(cell: XLSX.CellObject | undefined, header: string): string {
  if (!cell) return '';

  const isDateCol = isDateColumnHeader(header);

  if (cell.t === 'd' && cell.v instanceof Date && !Number.isNaN(cell.v.getTime())) {
    return formatDateObject(cell.v);
  }

  if (cell.t === 'n' && typeof cell.v === 'number') {
    const looksLikeDate =
      cell.v >= 25000 &&
      cell.v <= 80000 &&
      (isExcelDateFormat(cell.z) || isDateCol);

    if (looksLikeDate) {
      const formatted = formatExcelSerialDate(cell.v);
      if (formatted) return formatted;
    }

    // Avoid scientific notation for mobile/consumer ID numbers
    if (typeof cell.w === 'string' && cell.w.trim() && !/e[+-]\d+/i.test(cell.w)) {
      return cell.w.trim();
    }
    if (Number.isInteger(cell.v)) {
      return cell.v.toFixed(0);
    }
    return String(cell.v);
  }

  if (typeof cell.w === 'string' && cell.w.trim() !== '') {
    // If SheetJS auto-formatted a date string in US short format (e.g. 12/31/26) for a numeric cell
    const val = cell.w.trim();
    return isDateCol ? normalizeDateString(val) : val;
  }

  const rawText = String(cell.v ?? '').trim();
  return isDateCol ? normalizeDateString(rawText) : rawText;
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSheetResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: false,
    cellNF: true,
    cellText: true,
  });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('No sheet found in the uploaded file.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet || !sheet['!ref']) {
    throw new Error('The uploaded file appears to be empty.');
  }

  const range = XLSX.utils.decode_range(sheet['!ref']);
  const totalCols = range.e.c - range.s.c + 1;
  if (totalCols <= 0 || range.e.r < range.s.r) {
    throw new Error('The uploaded file appears to be empty.');
  }

  const headerRow: string[] = [];
  for (let c = range.s.c; c <= range.e.c; c += 1) {
    const headerCell = sheet[XLSX.utils.encode_cell({r: range.s.r, c})] as
      | XLSX.CellObject
      | undefined;
    const label = headerCell ? readCellValue(headerCell, '').trim() : '';
    headerRow.push(label || `Column ${c - range.s.c + 1}`);
  }

  const rows: RowData[] = [];
  for (let r = range.s.r + 1; r <= range.e.r; r += 1) {
    const rowObj: RowData = {};
    let hasAnyValue = false;

    for (let c = range.s.c; c <= range.e.c; c += 1) {
      const colName = headerRow[c - range.s.c];
      const cell = sheet[XLSX.utils.encode_cell({r, c})] as XLSX.CellObject | undefined;
      const value = readCellValue(cell, colName);
      if (value !== '') hasAnyValue = true;
      rowObj[colName] = value;
    }

    if (hasAnyValue) {
      rows.push(rowObj);
    }
  }

  if (rows.length === 0) {
    throw new Error('No data rows found beneath the header row.');
  }

  return {
    columns: headerRow,
    rows,
    fileName: file.name,
  };
}

export function downloadSampleExcel(rows: RowData[], fileName = 'Sample_Defaulters_List.xlsx') {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const colWidths = [
    {wch: 24},
    {wch: 20},
    {wch: 16},
    {wch: 24},
    {wch: 16},
    {wch: 14},
    {wch: 14},
  ];
  worksheet['!cols'] = colWidths;
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Defaulters');
  XLSX.writeFile(workbook, fileName);
}

function buildReportRows(campaign: CampaignRecord, list: RecipientRecord[]) {
  return list.map((recipient, idx) => {
    const personalized = renderTemplateMessage(campaign.messageTemplate, recipient.row, {
      phone: recipient.rawPhone,
      name: recipient.name,
      amount: recipient.rawAmount,
    });
    const waLink = recipient.isValid ? buildWhatsAppLink(recipient.phone, personalized) : '';
    const smsLink = recipient.isValid ? buildSmsLink(recipient.phone, personalized) : '';
    const statusLabel = recipient.isDuplicate
      ? 'Duplicate'
      : !recipient.isValid
        ? 'Invalid'
        : recipient.status === 'blocked'
          ? 'BLOCKED / NO WHATSAPP'
          : recipient.status.toUpperCase();

    return {
      '#': idx + 1,
      ...recipient.row,
      'Normalized Mobile': recipient.isValid ? `+${recipient.phone}` : recipient.rawPhone,
      'Delivery Status': statusLabel,
      'Follow-up Channel': recipient.followUpChannel ? recipient.followUpChannel.toUpperCase() : '',
      'Sent At': recipient.sentAt ? new Date(recipient.sentAt).toLocaleString('en-IN') : '',
      'Personalized Message': personalized,
      'WhatsApp Link': waLink,
      'SMS Link': smsLink,
    };
  });
}

function getSafeFileName(name: string): string {
  return (name || 'SandeshSetu_Campaign')
    .replace(/[^a-zA-Z0-9_\-\u0900-\u097F]+/g, '_')
    .slice(0, 48);
}

export function exportCampaignReport(
  campaign: CampaignRecord,
  format: 'xlsx' | 'csv' = 'xlsx',
) {
  const exportRows = buildReportRows(campaign, campaign.recipients);
  const worksheet = XLSX.utils.json_to_sheet(exportRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Campaign Report');

  const safeName = getSafeFileName(campaign.name);
  if (format === 'csv') {
    XLSX.writeFile(workbook, `${safeName}_Report.csv`, {bookType: 'csv'});
  } else {
    XLSX.writeFile(workbook, `${safeName}_Report.xlsx`);
  }
}

export function exportBlockedFollowUpReport(campaign: CampaignRecord) {
  const followUpList = campaign.recipients.filter(
    (r) =>
      r.isValid &&
      !r.isDuplicate &&
      (r.status === 'blocked' || r.status === 'failed' || r.status === 'skipped'),
  );
  if (followUpList.length === 0) return;

  const exportRows = buildReportRows(campaign, followUpList);
  const worksheet = XLSX.utils.json_to_sheet(exportRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Follow-up List');

  const safeName = getSafeFileName(campaign.name);
  XLSX.writeFile(workbook, `${safeName}_Blocked_FollowUp.xlsx`);
}
