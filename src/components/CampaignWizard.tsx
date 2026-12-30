import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bold,
  Check,
  Code,
  Download,
  FileSpreadsheet,
  Italic,
  Save,
  Search,
  Smile,
  Strikethrough,
  Trash2,
  Upload,
} from 'lucide-react';
import React, {useMemo, useRef, useState} from 'react';
import {SAMPLE_DEFAULTER_ROWS} from '../data/defaults';
import type {Translations} from '../i18n';
import type {
  CampaignRecord,
  ContactList,
  DuplicateMode,
  MessageTemplate,
  RecipientRecord,
  RowData,
  WhatsAppApiStatus,
} from '../types';
import {downloadSampleExcel, parseSpreadsheetFile} from '../utils/excel';
import {formatPhoneDisplay, normalizePhoneNumber, parseManualPhoneLines} from '../utils/phone';
import {
  autoDetectColumns,
  extractTemplateVariables,
  formatINR,
  formatINRPlain,
  guessColumnByKeywords,
  parseAmountValue,
  renderTemplateMessage,
} from '../utils/template';
import {DispatchRunner} from './DispatchRunner';
import {WhatsAppPreview} from './WhatsAppPreview';

const QUICK_EMOJIS = ['🙏', '⚡', '⚠️', '₹', '📞', '✅', '📄', '🔔', '📅', '🤝'];

const COUNTRY_CODES = [
  {code: '+91', label: 'India (+91)'},
  {code: '+1', label: 'USA/CA (+1)'},
  {code: '+44', label: 'UK (+44)'},
  {code: '+971', label: 'UAE (+971)'},
];

interface CampaignWizardProps {
  t: Translations;
  senderName: string;
  contactLists: ContactList[];
  templates: MessageTemplate[];
  apiStatus: WhatsAppApiStatus;
  activeCampaign: CampaignRecord | null;
  initialList?: ContactList | null;
  initialTemplate?: MessageTemplate | null;
  onSaveContactList: (list: ContactList) => void;
  onSaveTemplate: (template: MessageTemplate) => void;
  onSaveCampaign: (campaign: CampaignRecord) => void;
  onClearInitialProps: () => void;
}

function buildRecipients(
  rows: RowData[],
  columns: string[],
  phoneColumn: string,
  nameColumn: string,
  amountColumn: string,
  countryCode: string,
  duplicateMode: DuplicateMode,
): RecipientRecord[] {
  const meterIdColumn = guessColumnByKeywords(columns, [
    'consumer number',
    'consumer no',
    'meter number',
    'meter no',
    'meter',
    'account no',
    'account',
    'id',
    'ग्राहक क्र',
    'मीटर',
  ]);

  if (duplicateMode === 'group_by_phone') {
    const grouped = new Map<string, {rows: RowData[]; firstIndex: number}>();
    const invalidRecords: RecipientRecord[] = [];

    rows.forEach((row, index) => {
      const rawPhone = phoneColumn ? row[phoneColumn] ?? '' : '';
      const {normalized, isValid} = normalizePhoneNumber(rawPhone, countryCode);
      if (!isValid) {
        const rawAmount = amountColumn ? row[amountColumn] ?? '' : '';
        invalidRecords.push({
          id: `rec-invalid-${index}`,
          phone: normalized,
          rawPhone,
          name: nameColumn ? row[nameColumn] ?? '' : '',
          amount: parseAmountValue(rawAmount),
          rawAmount,
          row,
          isValid: false,
          isDuplicate: false,
          meterCount: 1,
          status: 'pending',
        });
        return;
      }

      const existing = grouped.get(normalized);
      if (existing) {
        existing.rows.push(row);
      } else {
        grouped.set(normalized, {rows: [row], firstIndex: index});
      }
    });

    const mergedRecords: RecipientRecord[] = [];
    grouped.forEach(({rows: groupRows, firstIndex}, normalized) => {
      const baseRow = {...groupRows[0]};
      const rawPhone = phoneColumn ? baseRow[phoneColumn] ?? '' : '';
      const name = nameColumn ? baseRow[nameColumn] ?? '' : '';

      let totalAmount = 0;
      let hasAnyAmount = false;
      const summaryLines: string[] = [];
      const meterIds: string[] = [];

      groupRows.forEach((item, idx) => {
        const rawAmt = amountColumn ? item[amountColumn] ?? '' : '';
        const parsedAmt = parseAmountValue(rawAmt);
        if (parsedAmt !== null) {
          totalAmount += parsedAmt;
          hasAnyAmount = true;
        }

        const meterLabel =
          (meterIdColumn ? item[meterIdColumn] : '') ||
          (nameColumn ? item[nameColumn] : '') ||
          `Meter ${idx + 1}`;
        if (meterLabel && !meterIds.includes(meterLabel)) {
          meterIds.push(meterLabel);
        }

        const amtText = parsedAmt !== null ? formatINR(parsedAmt) : rawAmt || '—';
        summaryLines.push(`${idx + 1}) ${meterLabel} — ${amtText}`);
      });

      const formattedTotal = hasAnyAmount ? formatINRPlain(totalAmount) : '';
      if (amountColumn && hasAnyAmount) {
        baseRow[amountColumn] = formattedTotal;
      }
      if (meterIdColumn && meterIds.length > 1) {
        baseRow[meterIdColumn] = meterIds.join(', ');
      }
      baseRow.METER_SUMMARY = summaryLines.join('\n');
      baseRow.METER_COUNT = String(groupRows.length);
      baseRow.TOTAL_ARREARS = formattedTotal;

      mergedRecords.push({
        id: `rec-grp-${firstIndex}-${normalized}`,
        phone: normalized,
        rawPhone,
        name,
        amount: hasAnyAmount ? totalAmount : null,
        rawAmount: hasAnyAmount ? formattedTotal : amountColumn ? baseRow[amountColumn] ?? '' : '',
        row: baseRow,
        isValid: true,
        isDuplicate: false,
        meterCount: groupRows.length,
        status: 'pending',
      });
    });

    return [...mergedRecords, ...invalidRecords];
  }

  const seenPhones = new Set<string>();
  const seenPhoneMeters = new Set<string>();
  return rows.map((row, index) => {
    const rawPhone = phoneColumn ? row[phoneColumn] ?? '' : '';
    const {normalized, isValid} = normalizePhoneNumber(rawPhone, countryCode);
    const meterLabel = meterIdColumn ? row[meterIdColumn] ?? '' : '';
    const meterKey = meterLabel.trim().toLowerCase();

    let isDuplicate = false;
    if (isValid) {
      if (duplicateMode === 'skip_duplicates') {
        isDuplicate = seenPhones.has(normalized);
        seenPhones.add(normalized);
      } else if (duplicateMode === 'keep_all' && meterKey) {
        const pairKey = `${normalized}|${meterKey}`;
        isDuplicate = seenPhoneMeters.has(pairKey);
        seenPhoneMeters.add(pairKey);
      }
    }

    const name = nameColumn ? row[nameColumn] ?? '' : '';
    const rawAmount = amountColumn ? row[amountColumn] ?? '' : '';
    const amount = parseAmountValue(rawAmount);
    const enrichedRow: RowData = {
      ...row,
      METER_COUNT: '1',
      METER_SUMMARY: `1) ${meterLabel || name || 'Meter'} — ${amount !== null ? formatINR(amount) : rawAmount || '—'}`,
      TOTAL_ARREARS: amount !== null ? formatINRPlain(amount) : rawAmount,
    };

    return {
      id: `rec-${index}-${normalized || 'invalid'}`,
      phone: normalized,
      rawPhone,
      name,
      amount,
      rawAmount,
      row: enrichedRow,
      isValid,
      isDuplicate,
      meterCount: 1,
      status: 'pending',
    };
  });
}

export function CampaignWizard({
  t,
  senderName,
  contactLists,
  templates,
  apiStatus,
  activeCampaign,
  initialList,
  initialTemplate,
  onSaveContactList,
  onSaveTemplate,
  onSaveCampaign,
  onClearInitialProps,
}: CampaignWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(() => (activeCampaign ? 3 : 1));
  const [inputTab, setInputTab] = useState<'excel' | 'manual' | 'lists'>('excel');

  const [campaignId, setCampaignId] = useState<string>(
    () => activeCampaign?.id || `camp-${Date.now()}`,
  );
  const [campaignName, setCampaignName] = useState<string>(
    () =>
      activeCampaign?.name ||
      `${senderName} — ${new Date().toLocaleDateString('en-IN')}`,
  );
  const [countryCode, setCountryCode] = useState<string>(activeCampaign?.countryCode || '+91');
  const [duplicateMode, setDuplicateMode] = useState<DuplicateMode>(
    activeCampaign?.duplicateMode || 'keep_all',
  );

  const [columns, setColumns] = useState<string[]>(() => {
    if (activeCampaign) return activeCampaign.columns;
    if (initialList) return initialList.columns;
    return [];
  });

  const [rows, setRows] = useState<RowData[]>(() => {
    if (activeCampaign) return activeCampaign.recipients.map((r) => r.row);
    if (initialList) return initialList.rows;
    return [];
  });

  const [phoneColumn, setPhoneColumn] = useState<string>(() => {
    if (activeCampaign) return activeCampaign.phoneColumn;
    if (initialList) return initialList.phoneColumn;
    return '';
  });
  const [nameColumn, setNameColumn] = useState<string>(() => {
    if (activeCampaign) return activeCampaign.nameColumn;
    if (initialList) return initialList.nameColumn;
    return '';
  });
  const [amountColumn, setAmountColumn] = useState<string>(() => {
    if (activeCampaign) return activeCampaign.amountColumn;
    if (initialList) return initialList.amountColumn;
    return '';
  });

  const [loadedFileName, setLoadedFileName] = useState<string>(
    () => initialList?.name || '',
  );
  const [manualText, setManualText] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [messageTemplate, setMessageTemplate] = useState<string>(() => {
    if (activeCampaign) return activeCampaign.messageTemplate;
    if (initialTemplate) return initialTemplate.body;
    return templates[0]?.body || '';
  });
  const [previewRowIdx, setPreviewRowIdx] = useState<number>(0);
  const [showEmojiBar, setShowEmojiBar] = useState<boolean>(false);

  const [savingListOpen, setSavingListOpen] = useState<boolean>(false);
  const [newListName, setNewListName] = useState<string>('');
  const [listSavedToast, setListSavedToast] = useState<boolean>(false);

  const [savingTemplateOpen, setSavingTemplateOpen] = useState<boolean>(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState<string>('');
  const [templateSavedToast, setTemplateSavedToast] = useState<boolean>(false);

  const [persistedCampaign, setPersistedCampaign] = useState<CampaignRecord | null>(
    activeCampaign,
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const recipients = useMemo(() => {
    if (activeCampaign && persistedCampaign && step === 3) {
      return persistedCampaign.recipients;
    }
    return buildRecipients(
      rows,
      columns,
      phoneColumn,
      nameColumn,
      amountColumn,
      countryCode,
      duplicateMode,
    );
  }, [
    activeCampaign,
    persistedCampaign,
    step,
    rows,
    columns,
    phoneColumn,
    nameColumn,
    amountColumn,
    countryCode,
    duplicateMode,
  ]);

  const validRecipients = useMemo(
    () => recipients.filter((r) => r.isValid && !r.isDuplicate),
    [recipients],
  );
  const invalidCount = useMemo(() => recipients.filter((r) => !r.isValid).length, [recipients]);
  const duplicateCount = useMemo(
    () => recipients.filter((r) => r.isValid && r.isDuplicate).length,
    [recipients],
  );
  const meterIdColumn = useMemo(
    () =>
      guessColumnByKeywords(columns, [
        'consumer number',
        'consumer no',
        'meter number',
        'meter no',
        'meter',
        'account no',
        'account',
        'id',
        'ग्राहक क्र',
        'मीटर',
      ]),
    [columns],
  );
  const multiMeterCustomersCount = useMemo(
    () => validRecipients.filter((r) => (r.meterCount ?? 1) > 1).length,
    [validRecipients],
  );
  const sharedPhoneSeparateRowsCount = useMemo(() => {
    const counts = new Map<string, number>();
    validRecipients.forEach((r) => {
      counts.set(r.phone, (counts.get(r.phone) ?? 0) + 1);
    });
    let total = 0;
    counts.forEach((c) => {
      if (c > 1) total += c;
    });
    return total;
  }, [validRecipients]);
  const totalArrears = useMemo(
    () => validRecipients.reduce((sum, r) => sum + (r.amount ?? 0), 0),
    [validRecipients],
  );

  const filteredRecipients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recipients;
    return recipients.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.rawPhone.toLowerCase().includes(q) ||
        Object.values(r.row).some((val) => String(val).toLowerCase().includes(q)),
    );
  }, [recipients, searchQuery]);

  const usedVariables = useMemo(
    () => extractTemplateVariables(messageTemplate),
    [messageTemplate],
  );

  const availableColumnSet = useMemo(() => {
    const set = new Set(columns.map((c) => c.trim().toLowerCase()));
    set.add('meter_summary');
    set.add('meter_count');
    set.add('total_arrears');
    if (phoneColumn) set.add('phone');
    if (nameColumn) set.add('name');
    if (amountColumn) {
      set.add('amount');
      set.add('arrears');
    }
    return set;
  }, [columns, phoneColumn, nameColumn, amountColumn]);

  const missingVariables = useMemo(() => {
    if (columns.length === 0) return [];
    return usedVariables.filter((v) => !availableColumnSet.has(v.toLowerCase()));
  }, [columns.length, usedVariables, availableColumnSet]);

  const currentPreviewRecipient =
    validRecipients[Math.min(previewRowIdx, Math.max(validRecipients.length - 1, 0))] ||
    recipients[0] ||
    null;

  const previewMessageText = useMemo(() => {
    if (!currentPreviewRecipient) {
      return renderTemplateMessage(messageTemplate, SAMPLE_DEFAULTER_ROWS[0], {
        phone: '9820112233',
        name: 'Vasant Constructions',
        amount: '14850',
      });
    }
    return renderTemplateMessage(messageTemplate, currentPreviewRecipient.row, {
      phone: currentPreviewRecipient.rawPhone,
      name: currentPreviewRecipient.name,
      amount: currentPreviewRecipient.rawAmount,
    });
  }, [currentPreviewRecipient, messageTemplate]);

  async function handleFileUpload(file: File) {
    setUploadError('');
    try {
      const result = await parseSpreadsheetFile(file);
      const detected = autoDetectColumns(result.columns);
      setColumns(result.columns);
      setRows(result.rows);
      setPhoneColumn(detected.phoneColumn);
      setNameColumn(detected.nameColumn);
      setAmountColumn(detected.amountColumn);
      setLoadedFileName(result.fileName);
      setPreviewRowIdx(0);
      setPersistedCampaign(null);
      onClearInitialProps();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not read spreadsheet file.');
    }
  }

  function handleLoadManualNumbers() {
    const entries = parseManualPhoneLines(manualText);
    if (entries.length === 0) return;
    const newCols = ['Mobile Number'];
    const newRows = entries.map((num) => ({'Mobile Number': num}));
    setColumns(newCols);
    setRows(newRows);
    setPhoneColumn('Mobile Number');
    setNameColumn('');
    setAmountColumn('');
    setLoadedFileName(`Manual (${entries.length})`);
    setPreviewRowIdx(0);
    setPersistedCampaign(null);
    onClearInitialProps();
  }

  function handleSelectSavedList(list: ContactList) {
    setColumns(list.columns);
    setRows(list.rows);
    setPhoneColumn(list.phoneColumn);
    setNameColumn(list.nameColumn);
    setAmountColumn(list.amountColumn);
    setLoadedFileName(list.name);
    setPreviewRowIdx(0);
    setPersistedCampaign(null);
    onClearInitialProps();
  }

  function handleRemoveInvalid() {
    const kept: RowData[] = [];
    const seen = new Set<string>();
    const seenPairs = new Set<string>();
    rows.forEach((row) => {
      const rawPhone = phoneColumn ? row[phoneColumn] ?? '' : '';
      const {normalized, isValid} = normalizePhoneNumber(rawPhone, countryCode);
      if (!isValid) return;
      if (duplicateMode === 'skip_duplicates') {
        if (seen.has(normalized)) return;
        seen.add(normalized);
      } else if (duplicateMode === 'keep_all' && meterIdColumn) {
        const meterKey = (row[meterIdColumn] ?? '').trim().toLowerCase();
        if (meterKey) {
          const pairKey = `${normalized}|${meterKey}`;
          if (seenPairs.has(pairKey)) return;
          seenPairs.add(pairKey);
        }
      }
      kept.push(row);
    });
    setRows(kept);
    setPreviewRowIdx(0);
  }

  function handleConfirmSaveList() {
    const trimmed = newListName.trim();
    if (!trimmed || rows.length === 0) return;
    onSaveContactList({
      id: `list-${Date.now()}`,
      name: trimmed,
      columns,
      rows,
      phoneColumn,
      nameColumn,
      amountColumn,
      createdAt: new Date().toISOString(),
    });
    setNewListName('');
    setSavingListOpen(false);
    setListSavedToast(true);
    window.setTimeout(() => setListSavedToast(false), 2500);
  }

  function handleConfirmSaveTemplate() {
    const trimmed = newTemplateTitle.trim();
    if (!trimmed || !messageTemplate.trim()) return;
    onSaveTemplate({
      id: `tpl-${Date.now()}`,
      title: trimmed,
      category: 'utility',
      body: messageTemplate,
      updatedAt: new Date().toISOString(),
    });
    setNewTemplateTitle('');
    setSavingTemplateOpen(false);
    setTemplateSavedToast(true);
    window.setTimeout(() => setTemplateSavedToast(false), 2500);
  }

  function insertAtCursor(snippet: string) {
    const textarea = textareaRef.current;
    if (!textarea) {
      setMessageTemplate((prev) => `${prev}${snippet}`);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const nextText = `${messageTemplate.slice(0, start)}${snippet}${messageTemplate.slice(end)}`;
    setMessageTemplate(nextText);
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  }

  function wrapSelection(wrapper: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = messageTemplate.slice(start, end) || 'text';
    const nextText = `${messageTemplate.slice(0, start)}${wrapper}${selected}${wrapper}${messageTemplate.slice(end)}`;
    setMessageTemplate(nextText);
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + wrapper.length,
        start + wrapper.length + selected.length,
      );
    });
  }

  function proceedToStep3() {
    const freshRecipients = buildRecipients(
      rows,
      columns,
      phoneColumn,
      nameColumn,
      amountColumn,
      countryCode,
      duplicateMode,
    );

    const record: CampaignRecord = persistedCampaign &&
      persistedCampaign.id === campaignId &&
      persistedCampaign.duplicateMode === duplicateMode &&
      persistedCampaign.messageTemplate === messageTemplate &&
      persistedCampaign.recipients.length === freshRecipients.length
      ? persistedCampaign
      : {
          id: campaignId,
          name: campaignName.trim() || `${senderName} — ${new Date().toLocaleDateString('en-IN')}`,
          senderName,
          mode: apiStatus.configured ? 'cloud_api' : 'direct_queue',
          duplicateMode,
          countryCode,
          messageTemplate,
          columns,
          phoneColumn,
          nameColumn,
          amountColumn,
          recipients: freshRecipients,
          minDelaySec: 15,
          maxDelaySec: 30,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

    setPersistedCampaign(record);
    onSaveCampaign(record);
    setStep(3);
  }

  function handleUpdateCampaign(updated: CampaignRecord) {
    setPersistedCampaign(updated);
    onSaveCampaign(updated);
  }

  function startBrandNew() {
    const newId = `camp-${Date.now()}`;
    setCampaignId(newId);
    setCampaignName(`${senderName} — ${new Date().toLocaleDateString('en-IN')}`);
    setPersistedCampaign(null);
    setRows([]);
    setColumns([]);
    setLoadedFileName('');
    setStep(1);
    onClearInitialProps();
  }

  return (
    <div className="space-y-6">
      {/* Top step bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {([1, 2, 3] as const).map((idx) => {
            const label =
              idx === 1 ? t.wizard.step1 : idx === 2 ? t.wizard.step2 : t.wizard.step3;
            const isCurrent = step === idx;
            const isUnlocked =
              idx === 1 || (idx === 2 && validRecipients.length > 0) || (idx === 3 && Boolean(persistedCampaign));
            return (
              <button
                key={idx}
                type="button"
                disabled={!isUnlocked}
                onClick={() => setStep(idx)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  isCurrent
                    ? 'bg-[#0B7A5C] text-white'
                    : isUnlocked
                      ? 'text-slate-700 hover:bg-slate-100'
                      : 'text-slate-400'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => downloadSampleExcel(SAMPLE_DEFAULTER_ROWS)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {t.actions.downloadSample}
        </button>
      </div>

      {/* STEP 1: Numbers & Excel Import */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.wizard.campaignName}
              </label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder={t.wizard.campaignNamePlaceholder}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:border-[#0B7A5C] focus:outline-none bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.wizard.countryCode}
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-[#0B7A5C] focus:outline-none bg-white"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            {/* Input source segmented tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              {(['excel', 'manual', 'lists'] as const).map((tabKey) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setInputTab(tabKey)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    inputTab === tabKey
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.wizard.tabs[tabKey]}
                </button>
              ))}
            </div>

            {inputTab === 'excel' && (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleFileUpload(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-slate-300 hover:border-[#0B7A5C] bg-slate-50/70 hover:bg-emerald-50/30 rounded-xl p-8 text-center cursor-pointer transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileUpload(file);
                    e.target.value = '';
                  }}
                />
                <Upload className="w-7 h-7 text-[#0B7A5C] mx-auto mb-2.5" />
                <p className="text-sm font-semibold text-slate-900">{t.wizard.dropzoneTitle}</p>
                <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto">
                  {t.wizard.dropzoneHint}
                </p>
                {loadedFileName && (
                  <p className="mt-3 text-xs font-medium text-emerald-700">
                    {loadedFileName} · {rows.length} rows
                  </p>
                )}
              </div>
            )}

            {inputTab === 'manual' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">{t.wizard.manualHint}</p>
                <textarea
                  rows={5}
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder={'9820112233\n9820445566\n9820778899'}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:border-[#0B7A5C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleLoadManualNumbers}
                  disabled={!manualText.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B7A5C] hover:bg-[#09634B] disabled:opacity-40 text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
                >
                  {t.actions.save}
                </button>
              </div>
            )}

            {inputTab === 'lists' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {contactLists.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.contacts.empty}</p>
                ) : (
                  contactLists.map((list) => (
                    <button
                      key={list.id}
                      type="button"
                      onClick={() => handleSelectSavedList(list)}
                      className="text-left p-4 border border-slate-200 hover:border-[#0B7A5C] rounded-lg transition-colors bg-slate-50/40 hover:bg-emerald-50/30 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileSpreadsheet className="w-4 h-4 text-[#0B7A5C] shrink-0" />
                        <p className="text-sm font-semibold text-slate-900 truncate">{list.name}</p>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        {list.rows.length} {t.contacts.rowsCount} · {list.phoneColumn}
                      </p>
                    </button>
                  ))
                )}
              </div>
            )}

            {uploadError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Column mapping & validation */}
            {rows.length > 0 && (
              <div className="pt-4 border-t border-slate-200 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      {t.wizard.phoneCol}
                    </label>
                    <select
                      value={phoneColumn}
                      onChange={(e) => setPhoneColumn(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-[#0B7A5C] bg-white"
                    >
                      {columns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      {t.wizard.nameCol}
                    </label>
                    <select
                      value={nameColumn}
                      onChange={(e) => setNameColumn(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-[#0B7A5C] bg-white"
                    >
                      <option value="">{t.wizard.optionalNone}</option>
                      {columns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      {t.wizard.amountCol}
                    </label>
                    <select
                      value={amountColumn}
                      onChange={(e) => setAmountColumn(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-[#0B7A5C] bg-white"
                    >
                      <option value="">{t.wizard.optionalNone}</option>
                      {columns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Multi-meter / duplicate mobile handling */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-700">
                    {t.wizard.duplicateModeLabel}
                  </p>
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                    {([
                      ['keep_all', t.wizard.duplicateKeepAll],
                      ['group_by_phone', t.wizard.duplicateGroup],
                      ['skip_duplicates', t.wizard.duplicateSkip],
                    ] as const).map(([modeKey, label]) => (
                      <button
                        key={modeKey}
                        type="button"
                        onClick={() => {
                          setDuplicateMode(modeKey);
                          setPreviewRowIdx(0);
                          setPersistedCampaign(null);
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          duplicateMode === modeKey
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {duplicateMode === 'keep_all' && sharedPhoneSeparateRowsCount > 0 && (
                    <p className="text-xs text-emerald-700 font-medium">
                      {sharedPhoneSeparateRowsCount} {t.wizard.separateMeterNote}
                    </p>
                  )}
                  {duplicateMode === 'group_by_phone' && multiMeterCustomersCount > 0 && (
                    <p className="text-xs text-emerald-700 font-medium">
                      {multiMeterCustomersCount} {t.wizard.multiMeterNote}{' '}
                      <span className="font-normal text-slate-600">
                        {t.wizard.insertMultiMeterTip}
                      </span>
                    </p>
                  )}
                </div>

                {/* Validation stats & toolbar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-3 px-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                    <span className="text-emerald-700 font-semibold tabular-nums">
                      {t.wizard.valid}: {validRecipients.length}
                    </span>
                    <span className="text-red-700 font-medium tabular-nums">
                      {t.wizard.invalid}: {invalidCount}
                    </span>
                    <span className="text-amber-700 font-medium tabular-nums">
                      {t.wizard.duplicate}: {duplicateCount}
                    </span>
                    {totalArrears > 0 && (
                      <span className="text-slate-900 font-semibold font-mono tabular-nums">
                        {t.wizard.totalArrears}: {formatINR(totalArrears)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(invalidCount > 0 || duplicateCount > 0) && (
                      <button
                        type="button"
                        onClick={handleRemoveInvalid}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {t.actions.removeInvalid}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setNewListName(loadedFileName.replace(/\.(xlsx|xls|csv)$/i, ''));
                        setSavingListOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      {listSavedToast ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          {t.actions.save}
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          {t.actions.saveList}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {savingListOpen && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <input
                      type="text"
                      value={newListName}
                      onChange={(e) => setNewListName(e.target.value)}
                      placeholder={t.wizard.campaignName}
                      className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmSaveList}
                        className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0B7A5C] rounded-lg hover:bg-[#09634B] cursor-pointer"
                      >
                        {t.actions.save}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSavingListOpen(false)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        {t.actions.cancel}
                      </button>
                    </div>
                  </div>
                )}

                {/* Searchable data preview */}
                <div className="space-y-3">
                  <div className="relative max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.wizard.searchPlaceholder}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:border-[#0B7A5C] focus:outline-none"
                    />
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto max-h-72 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                          <tr>
                            <th className="py-2.5 px-3 font-medium">#</th>
                            <th className="py-2.5 px-3 font-medium">{t.wizard.nameCol}</th>
                            <th className="py-2.5 px-3 font-medium">{t.wizard.phoneCol}</th>
                            <th className="py-2.5 px-3 font-medium text-right">
                              {t.wizard.amountCol}
                            </th>
                            <th className="py-2.5 px-3 font-medium text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredRecipients.slice(0, 100).map((r, i) => (
                            <tr key={r.id} className="hover:bg-slate-50">
                              <td className="py-2 px-3 font-mono tabular-nums text-slate-400">
                                {i + 1}
                              </td>
                              <td className="py-2 px-3 text-slate-900 font-medium max-w-[240px]">
                                <span className="truncate block">{r.name || '—'}</span>
                                {meterIdColumn && r.row[meterIdColumn] && (
                                  <span className="block text-[11px] text-slate-500 font-mono tabular-nums truncate">
                                    {t.wizard.consumerNoLabel}: {r.row[meterIdColumn]}
                                  </span>
                                )}
                                {(r.meterCount ?? 1) > 1 && (
                                  <span className="text-[11px] text-emerald-700 font-medium tabular-nums">
                                    {r.meterCount} {t.wizard.metersLabel}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                                {r.isValid ? formatPhoneDisplay(r.phone, countryCode) : r.rawPhone || '—'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                                {r.amount !== null ? formatINR(r.amount) : r.rawAmount || '—'}
                              </td>
                              <td className="py-2 px-3 text-right whitespace-nowrap">
                                {r.isDuplicate ? (
                                  <span className="text-amber-700 font-medium">
                                    {t.wizard.duplicate}
                                  </span>
                                ) : r.isValid ? (
                                  <span className="text-emerald-700 font-medium">
                                    {t.wizard.valid}
                                  </span>
                                ) : (
                                  <span className="text-red-700 font-medium">
                                    {t.wizard.invalid}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3">
            {validRecipients.length === 0 && (
              <p className="text-xs text-slate-500">{t.wizard.noRecipientsYet}</p>
            )}
            <button
              type="button"
              disabled={validRecipients.length === 0}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B7A5C] hover:bg-[#09634B] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              {t.actions.nextMessage}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Compose Message + Live Preview */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Message editor */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.wizard.chooseTemplate}
                  </label>
                  <select
                    onChange={(e) => {
                      const found = templates.find((tpl) => tpl.id === e.target.value);
                      if (found) setMessageTemplate(found.body);
                    }}
                    defaultValue=""
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-[#0B7A5C] bg-white"
                  >
                    <option value="" disabled>
                      {t.wizard.chooseTemplate}…
                    </option>
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.title}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setSavingTemplateOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {templateSavedToast ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      {t.actions.save}
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      {t.actions.saveTemplate}
                    </>
                  )}
                </button>
              </div>

              {savingTemplateOpen && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <input
                    type="text"
                    value={newTemplateTitle}
                    onChange={(e) => setNewTemplateTitle(e.target.value)}
                    placeholder={t.templates.templateName}
                    className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmSaveTemplate}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0B7A5C] rounded-lg hover:bg-[#09634B] cursor-pointer"
                    >
                      {t.actions.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavingTemplateOpen(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      {t.actions.cancel}
                    </button>
                  </div>
                </div>
              )}

              {/* Formatting toolbar */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  {t.wizard.messageLabel}
                </label>
                <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-50 border border-slate-200 rounded-t-lg border-b-0">
                  <button
                    type="button"
                    onClick={() => wrapSelection('*')}
                    className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    title="Bold (*text*)"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => wrapSelection('_')}
                    className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    title="Italic (_text_)"
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => wrapSelection('~')}
                    className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    title="Strikethrough (~text~)"
                  >
                    <Strikethrough className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => wrapSelection('`')}
                    className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    title="Monospace (`text`)"
                  >
                    <Code className="w-4 h-4" />
                  </button>
                  <div className="w-px h-5 bg-slate-200 mx-1" />
                  <button
                    type="button"
                    onClick={() => setShowEmojiBar((prev) => !prev)}
                    className="p-1.5 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    title="Emoji"
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                  <span className="ml-auto text-[11px] font-mono tabular-nums text-slate-500 px-2">
                    {messageTemplate.length} chars
                  </span>
                </div>

                {showEmojiBar && (
                  <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50 border-x border-slate-200">
                    {QUICK_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => insertAtCursor(em)}
                        className="w-8 h-8 rounded hover:bg-slate-200 text-base transition-colors cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  ref={textareaRef}
                  rows={10}
                  value={messageTemplate}
                  onChange={(e) => setMessageTemplate(e.target.value)}
                  className="w-full px-3.5 py-3 text-sm leading-relaxed border border-slate-200 rounded-b-lg focus:border-[#0B7A5C] focus:outline-none resize-y"
                />
              </div>

              {/* Dynamic Variable Chips */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-700">{t.wizard.insertVariable}</p>
                <div className="flex flex-wrap gap-2">
                  {columns.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => insertAtCursor(`{{${col}}}`)}
                      className="px-2.5 py-1.5 text-xs font-mono bg-emerald-50 hover:bg-emerald-100 text-[#0B7A5C] border border-emerald-200 rounded-md transition-colors cursor-pointer"
                    >
                      {`{{${col}}}`}
                    </button>
                  ))}
                  {duplicateMode === 'group_by_phone' && (
                    <>
                      <button
                        type="button"
                        onClick={() => insertAtCursor('{{METER_SUMMARY}}')}
                        className="px-2.5 py-1.5 text-xs font-mono bg-slate-900 hover:bg-slate-800 text-white rounded-md transition-colors cursor-pointer"
                      >
                        {'{{METER_SUMMARY}}'}
                      </button>
                      <button
                        type="button"
                        onClick={() => insertAtCursor('{{METER_COUNT}}')}
                        className="px-2.5 py-1.5 text-xs font-mono bg-slate-900 hover:bg-slate-800 text-white rounded-md transition-colors cursor-pointer"
                      >
                        {'{{METER_COUNT}}'}
                      </button>
                    </>
                  )}
                  {columns.length === 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => insertAtCursor('{{Name}}')}
                        className="px-2.5 py-1.5 text-xs font-mono bg-emerald-50 text-[#0B7A5C] border border-emerald-200 rounded-md cursor-pointer"
                      >
                        {'{{Name}}'}
                      </button>
                      <button
                        type="button"
                        onClick={() => insertAtCursor('{{ARREARS}}')}
                        className="px-2.5 py-1.5 text-xs font-mono bg-emerald-50 text-[#0B7A5C] border border-emerald-200 rounded-md cursor-pointer"
                      >
                        {'{{ARREARS}}'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {missingVariables.length > 0 && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium">{t.wizard.missingVarWarning} </span>
                    <span className="font-mono">
                      {missingVariables.map((v) => `{{${v}}}`).join(', ')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Live WhatsApp Phone Preview */}
            <div className="lg:col-span-5 lg:sticky lg:top-6">
              <WhatsAppPreview
                t={t}
                senderName={senderName}
                recipientName={currentPreviewRecipient?.name || 'Sample Customer'}
                recipientPhone={currentPreviewRecipient?.phone || '919820112233'}
                countryCode={countryCode}
                messageText={previewMessageText}
                rowIndex={Math.min(previewRowIdx, Math.max(validRecipients.length - 1, 0))}
                totalRows={validRecipients.length}
                onPrev={() => setPreviewRowIdx((idx) => Math.max(0, idx - 1))}
                onNext={() =>
                  setPreviewRowIdx((idx) => Math.min(validRecipients.length - 1, idx + 1))
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.actions.back}
            </button>
            <button
              type="button"
              disabled={!messageTemplate.trim() || validRecipients.length === 0}
              onClick={proceedToStep3}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B7A5C] hover:bg-[#09634B] disabled:opacity-40 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              {t.actions.nextReview}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Review & Send Queue */}
      {step === 3 && persistedCampaign && (
        <DispatchRunner
          t={t}
          campaign={persistedCampaign}
          apiStatus={apiStatus}
          onBack={() => setStep(2)}
          onUpdateCampaign={handleUpdateCampaign}
          onNewCampaign={startBrandNew}
        />
      )}
    </div>
  );
}
