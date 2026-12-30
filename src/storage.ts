import {DEFAULT_CONTACT_LISTS, DEFAULT_TEMPLATES} from './data/defaults';
import type {CampaignRecord, ContactList, Language, MessageTemplate} from './types';

const KEYS = {
  templates: 'sandeshsetu_templates_v1',
  contactLists: 'sandeshsetu_lists_v1',
  campaigns: 'sandeshsetu_campaigns_v1',
  language: 'sandeshsetu_lang_v1',
  senderName: 'sandeshsetu_sender_name_v1',
} as const;

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadTemplates(): MessageTemplate[] {
  const stored = readJSON<MessageTemplate[] | null>(KEYS.templates, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return DEFAULT_TEMPLATES;
  }
  return stored;
}

export function saveTemplates(templates: MessageTemplate[]): void {
  writeJSON(KEYS.templates, templates);
}

export function loadContactLists(): ContactList[] {
  const stored = readJSON<ContactList[] | null>(KEYS.contactLists, null);
  if (!stored || !Array.isArray(stored)) {
    return DEFAULT_CONTACT_LISTS;
  }
  return stored;
}

export function saveContactLists(lists: ContactList[]): void {
  writeJSON(KEYS.contactLists, lists);
}

export function loadCampaigns(): CampaignRecord[] {
  const stored = readJSON<CampaignRecord[]>(KEYS.campaigns, []);
  return Array.isArray(stored) ? stored : [];
}

export function saveCampaigns(campaigns: CampaignRecord[]): void {
  writeJSON(KEYS.campaigns, campaigns);
}

export function loadLanguage(): Language {
  const raw = window.localStorage.getItem(KEYS.language);
  return raw === 'en' ? 'en' : 'mr';
}

export function saveLanguage(lang: Language): void {
  window.localStorage.setItem(KEYS.language, lang);
}

export function loadSenderName(): string {
  return window.localStorage.getItem(KEYS.senderName) || 'पालघर विभाग कार्यालय';
}

export function saveSenderName(name: string): void {
  window.localStorage.setItem(KEYS.senderName, name);
}
