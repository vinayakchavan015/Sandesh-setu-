export type Language = 'mr' | 'en';

export type NavTab = 'dashboard' | 'campaign' | 'contacts' | 'templates' | 'history' | 'settings';

export type SendStatus = 'pending' | 'sent' | 'skipped' | 'blocked' | 'failed';

export type SendingMode = 'direct_queue' | 'cloud_api';

export type DuplicateMode = 'group_by_phone' | 'keep_all' | 'skip_duplicates';

export type RowData = Record<string, string>;

export interface RecipientRecord {
  id: string;
  phone: string; // normalized digits with country code, e.g. 919820123456
  rawPhone: string;
  name: string;
  amount: number | null;
  rawAmount: string;
  row: RowData;
  isValid: boolean;
  isDuplicate: boolean;
  meterCount?: number;
  status: SendStatus;
  followUpChannel?: 'whatsapp' | 'sms' | 'call';
  sentAt?: string;
  messageId?: string;
  errorMessage?: string;
}

export interface MessageTemplate {
  id: string;
  title: string;
  category: 'utility' | 'business' | 'general';
  body: string;
  updatedAt: string;
}

export interface ContactList {
  id: string;
  name: string;
  columns: string[];
  rows: RowData[];
  phoneColumn: string;
  nameColumn: string;
  amountColumn: string;
  createdAt: string;
}

export interface CampaignRecord {
  id: string;
  name: string;
  senderName: string;
  mode: SendingMode;
  duplicateMode?: DuplicateMode;
  countryCode: string;
  messageTemplate: string;
  columns: string[];
  phoneColumn: string;
  nameColumn: string;
  amountColumn: string;
  recipients: RecipientRecord[];
  minDelaySec: number;
  maxDelaySec: number;
  metaTemplateName?: string;
  metaTemplateLang?: string;
  metaTemplateVars?: string[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface WhatsAppApiStatus {
  configured: boolean;
  apiVersion: string;
  mode: SendingMode;
}

export interface ParsedSheetResult {
  columns: string[];
  rows: RowData[];
  fileName: string;
}
