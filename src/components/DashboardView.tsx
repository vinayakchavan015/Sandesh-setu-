import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  FileText,
  Send,
  Users,
} from 'lucide-react';
import type {Translations} from '../i18n';
import type {CampaignRecord, ContactList, MessageTemplate, NavTab, WhatsAppApiStatus} from '../types';
import {formatINR} from '../utils/template';

interface DashboardViewProps {
  t: Translations;
  contactLists: ContactList[];
  templates: MessageTemplate[];
  campaigns: CampaignRecord[];
  apiStatus: WhatsAppApiStatus;
  onNavigate: (tab: NavTab) => void;
  onStartNewCampaign: () => void;
  onOpenCampaign: (campaign: CampaignRecord) => void;
}

export function DashboardView({
  t,
  contactLists,
  templates,
  campaigns,
  apiStatus,
  onNavigate,
  onStartNewCampaign,
  onOpenCampaign,
}: DashboardViewProps) {
  const totalSavedContacts = contactLists.reduce((acc, list) => acc + list.rows.length, 0);
  const totalMessagesSent = campaigns.reduce(
    (acc, camp) => acc + camp.recipients.filter((r) => r.status === 'sent').length,
    0,
  );

  const quickModules = [
    {
      key: 'campaign' as const,
      title: t.dashboard.cards.bulkTitle,
      desc: t.dashboard.cards.bulkDesc,
      icon: Send,
      action: onStartNewCampaign,
    },
    {
      key: 'contacts' as const,
      title: t.dashboard.cards.contactsTitle,
      desc: t.dashboard.cards.contactsDesc,
      icon: Users,
      action: () => onNavigate('contacts'),
    },
    {
      key: 'templates' as const,
      title: t.dashboard.cards.templatesTitle,
      desc: t.dashboard.cards.templatesDesc,
      icon: FileText,
      action: () => onNavigate('templates'),
    },
    {
      key: 'history' as const,
      title: t.dashboard.cards.historyTitle,
      desc: t.dashboard.cards.historyDesc,
      icon: BarChart3,
      action: () => onNavigate('history'),
    },
  ];

  const recentCampaigns = campaigns.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Header banner */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-emerald-700 mb-1.5">
            {apiStatus.configured ? t.dashboard.modeReadyApi : t.dashboard.modeReadyDirect}
          </p>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            {t.dashboard.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            {t.dashboard.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewCampaign}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B7A5C] hover:bg-[#09634B] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {t.actions.newCampaign}
        </button>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">{t.dashboard.stats.totalLists}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {contactLists.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">{t.dashboard.stats.savedContacts}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {totalSavedContacts.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">{t.dashboard.stats.messagesSent}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-2">
            {totalMessagesSent.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 font-medium">{t.dashboard.stats.totalTemplates}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {templates.length}
          </p>
        </div>
      </div>

      {/* Workspace modules */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">{t.dashboard.quickActionsTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={mod.action}
                className="group text-left bg-white border border-slate-200 hover:border-emerald-600/50 rounded-xl p-5 transition-colors flex items-start gap-4 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#0B7A5C] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{mod.title}</h3>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0B7A5C] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{mod.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Campaigns */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            {t.dashboard.recentCampaignsTitle}
          </h2>
          {campaigns.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-[#0B7A5C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.history} →
            </button>
          )}
        </div>

        {recentCampaigns.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-900">{t.dashboard.noCampaignsYet}</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {t.dashboard.noCampaignsHint}
            </p>
            <button
              type="button"
              onClick={onStartNewCampaign}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#0B7A5C] hover:bg-[#09634B] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {t.actions.newCampaign}
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <tr>
                    <th className="py-3 px-4">{t.wizard.campaignName}</th>
                    <th className="py-3 px-4 text-right">{t.wizard.valid}</th>
                    <th className="py-3 px-4 text-right">{t.wizard.status.sent}</th>
                    <th className="py-3 px-4 text-right">{t.wizard.totalArrears}</th>
                    <th className="py-3 px-4 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentCampaigns.map((camp) => {
                    const validRows = camp.recipients.filter((r) => r.isValid && !r.isDuplicate);
                    const sentCount = validRows.filter((r) => r.status === 'sent').length;
                    const arrearsSum = validRows.reduce((s, r) => s + (r.amount ?? 0), 0);

                    return (
                      <tr key={camp.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900 text-sm">{camp.name}</p>
                          <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                            {new Date(camp.createdAt).toLocaleDateString('en-IN')} ·{' '}
                            {camp.mode === 'cloud_api' ? 'Cloud API' : 'Direct Queue'}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {validRows.length}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-medium">
                          {sentCount}/{validRows.length}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                          {arrearsSum > 0 ? formatINR(arrearsSum) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenCampaign(camp)}
                            className="text-xs font-medium text-[#0B7A5C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t.actions.openRunner}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
