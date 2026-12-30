import {CheckCircle2, Globe, ShieldCheck} from 'lucide-react';
import type {Translations} from '../i18n';
import type {Language, WhatsAppApiStatus} from '../types';

interface SettingsViewProps {
  t: Translations;
  language: Language;
  senderName: string;
  apiStatus: WhatsAppApiStatus;
  onChangeLanguage: (lang: Language) => void;
  onChangeSenderName: (name: string) => void;
}

export function SettingsView({
  t,
  language,
  senderName,
  apiStatus,
  onChangeLanguage,
  onChangeSenderName,
}: SettingsViewProps) {
  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.settings.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.settings.subtitle}</p>
      </div>

      {/* Sender Profile & Language */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <h2 className="text-sm font-semibold text-slate-900">{t.settings.senderProfileTitle}</h2>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            {t.settings.senderNameField}
          </label>
          <input
            type="text"
            value={senderName}
            onChange={(e) => onChangeSenderName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C]"
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-2">
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            {t.settings.languageField}
          </label>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => onChangeLanguage('mr')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                language === 'mr' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              मराठी (Marathi)
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                language === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              English
            </button>
          </div>
        </div>
      </div>

      {/* WhatsApp Cloud API Status */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <CheckCircle2
            className={`w-4 h-4 ${apiStatus.configured ? 'text-emerald-700' : 'text-amber-600'}`}
          />
          <h2 className="text-sm font-semibold text-slate-900">{t.settings.apiStatusTitle}</h2>
        </div>
        <p className="text-xs font-medium text-slate-800">
          {apiStatus.configured ? t.settings.apiConfigured : t.settings.apiNotConfigured}
        </p>
        <p className="text-xs text-slate-600 leading-relaxed">{t.settings.apiEnvHint}</p>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-700 space-y-1">
          <p>WHATSAPP_ACCESS_TOKEN=...</p>
          <p>WHATSAPP_PHONE_NUMBER_ID=...</p>
          <p>WHATSAPP_API_VERSION=v21.0</p>
        </div>
      </div>

      {/* Anti-Ban Guide */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#0B7A5C]" />
          <h2 className="text-sm font-semibold text-slate-900">{t.settings.antiBanGuideTitle}</h2>
        </div>
        <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-disc pl-5">
          {t.settings.antiBanTips.map((tip, idx) => (
            <li key={idx}>{tip}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
