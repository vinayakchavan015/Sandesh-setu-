import * as XLSX from 'xlsx';
import type {CampaignRecord, ParsedSheetResult, RecipientRecord, RowData} from '../types';
import {buildSmsLink, buildWhatsAppLink} from './phone';
import {renderTemplateMessage} from './template';

export async function parseSpreadsheetFile(file: File): Promise<ParsedSheetResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {type: 'array', raw: false});
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('No sheet found in the uploaded file.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (matrix.length < 1) {
    throw new Error('The uploaded file appears to be empty.');
  }

  const headerRow = matrix[0].map((cell, index) => {
    const label = String(cell ?? '').trim();
    return label || `Column ${index + 1}`;
  });

  const rows: RowData[] = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const sourceRow = matrix[i];
    if (!sourceRow || sourceRow.every((cell) => String(cell ?? '').trim() === '')) {
      continue;
    }
    const rowObj: RowData = {};
    headerRow.forEach((col, colIndex) => {
      rowObj[col] = String(sourceRow[colIndex] ?? '').trim();
    });
    rows.push(rowObj);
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
