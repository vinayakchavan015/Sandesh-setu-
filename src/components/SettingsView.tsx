import {CheckCircle2, Download, Globe, ShieldCheck} from 'lucide-react';
import type {Translations} from '../i18n';
import type {Language, WhatsAppApiStatus} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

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
  const isMarathi = language === 'mr';

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.settings.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.settings.subtitle}</p>
      </div>

      {/* App Logo & Install */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src="/pwa-192x192.png"
            alt="SandeshSetu app logo"
            className="w-16 h-16 rounded-2xl border border-slate-200 shrink-0"
          />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              {isMarathi ? 'ॲप लोगो आणि इन्स्टॉलेशन' : 'App Logo & Install'}
            </h2>
            <p className="text-xs text-slate-600">
              {isMarathi
                ? 'मोबाईल किंवा कॉम्प्युटरवर इन्स्टॉल करा किंवा WhatsApp Business प्रोफाइलसाठी लोगो डाउनलोड करा.'
                : 'Install on mobile/desktop or download the logo for your WhatsApp Business profile.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="/pwa-512x512.png"
                download="SandeshSetu_Logo_512.png"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0B7A5C] hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                PNG (512×512)
              </a>
              <a
                href="/icon.svg"
                download="SandeshSetu_Logo.svg"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0B7A5C] hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                SVG
              </a>
            </div>
          </div>
        </div>
        <div className="shrink-0">
          <PWAInstallButton language={language} />
        </div>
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
