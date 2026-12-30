import {BarChart3, Download, ExternalLink, Trash2} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {Translations} from '../i18n';
import type {CampaignRecord} from '../types';
import {exportCampaignReport} from '../utils/excel';
import {formatINR} from '../utils/template';

interface HistoryViewProps {
  t: Translations;
  campaigns: CampaignRecord[];
  onOpenCampaign: (campaign: CampaignRecord) => void;
  onDeleteCampaign: (id: string) => void;
}

export function HistoryView({
  t,
  campaigns,
  onOpenCampaign,
  onDeleteCampaign,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'completed' | 'in_progress'>('all');

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (filter === 'completed') return Boolean(c.completedAt);
      if (filter === 'in_progress') return !c.completedAt;
      return true;
    });
  }, [campaigns, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.history.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.history.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {([
            ['all', t.history.filterAll],
            ['in_progress', t.history.filterInProgress],
            ['completed', t.history.filterCompleted],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <BarChart3 className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-900">{t.history.empty}</p>
          <p className="text-xs text-slate-500 mt-1">{t.history.emptyHint}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((camp) => {
            const validRows = camp.recipients.filter((r) => r.isValid && !r.isDuplicate);
            const sentCount = validRows.filter((r) => r.status === 'sent').length;
            const pct = validRows.length > 0 ? Math.round((sentCount / validRows.length) * 100) : 0;
            const arrearsSum = validRows.reduce((s, r) => s + (r.amount ?? 0), 0);

            return (
              <div
                key={camp.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{camp.name}</h3>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {new Date(camp.createdAt).toLocaleString('en-IN')} ·{' '}
                      {camp.mode === 'cloud_api' ? 'Cloud API' : 'Direct Queue'} ·{' '}
                      {arrearsSum > 0 ? formatINR(arrearsSum) : '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 max-w-md">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0B7A5C]" style={{width: `${pct}%`}} />
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-700">
                      {sentCount}/{validRows.length} ({pct}%)
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenCampaign(camp)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0B7A5C] hover:bg-[#09634B] rounded-lg cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t.actions.openRunner}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportCampaignReport(camp, 'xlsx')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCampaign(camp.id)}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                    aria-label={t.actions.delete}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
