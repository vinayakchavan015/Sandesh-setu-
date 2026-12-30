import {AlertCircle, Download, FileSpreadsheet, Send, Trash2, Upload} from 'lucide-react';
import {useRef, useState} from 'react';
import {SAMPLE_DEFAULTER_ROWS} from '../data/defaults';
import type {Translations} from '../i18n';
import type {ContactList} from '../types';
import {downloadSampleExcel, parseSpreadsheetFile} from '../utils/excel';
import {autoDetectColumns} from '../utils/template';

interface ContactsViewProps {
  t: Translations;
  contactLists: ContactList[];
  onSaveList: (list: ContactList) => void;
  onDeleteList: (id: string) => void;
  onUseList: (list: ContactList) => void;
}

export function ContactsView({
  t,
  contactLists,
  onSaveList,
  onDeleteList,
  onUseList,
}: ContactsViewProps) {
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleImportFile(file: File) {
    setError('');
    try {
      const result = await parseSpreadsheetFile(file);
      const detected = autoDetectColumns(result.columns);
      onSaveList({
        id: `list-${Date.now()}`,
        name: result.fileName.replace(/\.(xlsx|xls|csv)$/i, ''),
        columns: result.columns,
        rows: result.rows,
        phoneColumn: detected.phoneColumn,
        nameColumn: detected.nameColumn,
        amountColumn: detected.amountColumn,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse spreadsheet.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.contacts.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.contacts.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadSampleExcel(SAMPLE_DEFAULTER_ROWS)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t.actions.downloadSample}
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0B7A5C] hover:bg-[#09634B] rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {t.contacts.importNew}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportFile(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {contactLists.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-900">{t.contacts.empty}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contactLists.map((list) => (
            <div
              key={list.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#0B7A5C] flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{list.name}</h3>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {list.rows.length} {t.contacts.rowsCount} ·{' '}
                      {new Date(list.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteList(list.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                  aria-label={t.actions.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  <span className="text-slate-400">{t.wizard.phoneCol}: </span>
                  <span className="font-mono text-slate-800">{list.phoneColumn || '—'}</span>
                </p>
                <p>
                  <span className="text-slate-400">{t.wizard.amountCol}: </span>
                  <span className="font-mono text-slate-800">{list.amountColumn || '—'}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => onUseList(list)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B7A5C] hover:bg-[#09634B] text-white text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {t.actions.useList}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
