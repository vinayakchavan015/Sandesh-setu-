import {
  BarChart3,
  FileText,
  LayoutDashboard,
  Menu,
  Send,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {CampaignWizard} from './components/CampaignWizard';
import {ContactsView} from './components/ContactsView';
import {DashboardView} from './components/DashboardView';
import {HistoryView} from './components/HistoryView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SettingsView} from './components/SettingsView';
import {TemplatesView} from './components/TemplatesView';
import {TRANSLATIONS} from './i18n';
import {
  loadCampaigns,
  loadContactLists,
  loadLanguage,
  loadSenderName,
  loadTemplates,
  saveCampaigns,
  saveContactLists,
  saveLanguage,
  saveSenderName,
  saveTemplates,
} from './storage';
import type {
  CampaignRecord,
  ContactList,
  Language,
  MessageTemplate,
  NavTab,
  WhatsAppApiStatus,
} from './types';

export default function App() {
  const [language, setLanguage] = useState<Language>(() => loadLanguage());
  const [senderName, setSenderName] = useState<string>(() => loadSenderName());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [templates, setTemplates] = useState<MessageTemplate[]>(() => loadTemplates());
  const [contactLists, setContactLists] = useState<ContactList[]>(() => loadContactLists());
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>(() => loadCampaigns());

  const [activeCampaign, setActiveCampaign] = useState<CampaignRecord | null>(null);
  const [initialList, setInitialList] = useState<ContactList | null>(null);
  const [initialTemplate, setInitialTemplate] = useState<MessageTemplate | null>(null);
  const [wizardInstanceKey, setWizardInstanceKey] = useState<number>(1);

  const [apiStatus, setApiStatus] = useState<WhatsAppApiStatus>({
    configured: false,
    apiVersion: 'v21.0',
    mode: 'direct_queue',
  });

  const t = TRANSLATIONS[language];

  useEffect(() => {
    let active = true;
    fetch('/api/whatsapp/status')
      .then((res) => res.json())
      .then((data: WhatsAppApiStatus) => {
        if (active && typeof data.configured === 'boolean') {
          setApiStatus(data);
        }
      })
      .catch(() => {
        // Default safely to direct_queue mode if server check fails
      });
    return () => {
      active = false;
    };
  }, []);

  function handleChangeLanguage(lang: Language) {
    setLanguage(lang);
    saveLanguage(lang);
  }

  function handleChangeSenderName(name: string) {
    setSenderName(name);
    saveSenderName(name);
  }

  function handleSaveTemplate(tpl: MessageTemplate) {
    setTemplates((prev) => {
      const exists = prev.some((item) => item.id === tpl.id);
      const next = exists ? prev.map((item) => (item.id === tpl.id ? tpl : item)) : [tpl, ...prev];
      saveTemplates(next);
      return next;
    });
  }

  function handleDeleteTemplate(id: string) {
    setTemplates((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveTemplates(next);
      return next;
    });
  }

  function handleSaveContactList(list: ContactList) {
    setContactLists((prev) => {
      const next = [list, ...prev];
      saveContactLists(next);
      return next;
    });
  }

  function handleDeleteContactList(id: string) {
    setContactLists((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveContactLists(next);
      return next;
    });
  }

  function handleSaveCampaign(campaign: CampaignRecord) {
    setCampaigns((prev) => {
      const exists = prev.some((item) => item.id === campaign.id);
      const next = exists
        ? prev.map((item) => (item.id === campaign.id ? campaign : item))
        : [campaign, ...prev];
      saveCampaigns(next);
      return next;
    });
  }

  function handleDeleteCampaign(id: string) {
    setCampaigns((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveCampaigns(next);
      return next;
    });
    if (activeCampaign?.id === id) {
      setActiveCampaign(null);
    }
  }

  function startNewCampaign() {
    setActiveCampaign(null);
    setInitialList(null);
    setInitialTemplate(null);
    setWizardInstanceKey((k) => k + 1);
    setActiveTab('campaign');
    setMobileMenuOpen(false);
  }

  function openExistingCampaign(campaign: CampaignRecord) {
    setActiveCampaign(campaign);
    setInitialList(null);
    setInitialTemplate(null);
    setWizardInstanceKey((k) => k + 1);
    setActiveTab('campaign');
    setMobileMenuOpen(false);
  }

  function useListInCampaign(list: ContactList) {
    setActiveCampaign(null);
    setInitialList(list);
    setInitialTemplate(null);
    setWizardInstanceKey((k) => k + 1);
    setActiveTab('campaign');
  }

  function useTemplateInCampaign(tpl: MessageTemplate) {
    setActiveCampaign(null);
    setInitialTemplate(tpl);
    setWizardInstanceKey((k) => k + 1);
    setActiveTab('campaign');
  }

  const navItems: Array<{key: NavTab; label: string; icon: typeof LayoutDashboard}> = [
    {key: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard},
    {key: 'campaign', label: t.nav.campaign, icon: Send},
    {key: 'contacts', label: t.nav.contacts, icon: Users},
    {key: 'templates', label: t.nav.templates, icon: FileText},
    {key: 'history', label: t.nav.history, icon: BarChart3},
    {key: 'settings', label: t.nav.settings, icon: Settings},
  ];

  const currentNavLabel = navItems.find((item) => item.key === activeTab)?.label || t.brandName;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-2.5">
          <img
            src="/pwa-192x192.png"
            alt={t.brandName}
            className="w-8 h-8 rounded-lg shrink-0"
          />
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            {t.brandName}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-[#0B7A5C]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <PWAInstallButton language={language} compact />
          <div className="text-xs text-slate-500 truncate">{senderName}</div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleChangeLanguage('mr')}
              className={`flex-1 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                language === 'mr' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              मराठी
            </button>
            <button
              type="button"
              onClick={() => handleChangeLanguage('en')}
              className={`flex-1 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                language === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src="/pwa-192x192.png"
                  alt={t.brandName}
                  className="w-8 h-8 rounded-lg shrink-0"
                />
                <span className="text-base font-bold text-slate-900">{t.brandName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      active ? 'bg-emerald-50 text-[#0B7A5C]' : 'text-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-3">
              <PWAInstallButton language={language} compact />
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => handleChangeLanguage('mr')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    language === 'mr' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  मराठी
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeLanguage('en')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    language === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 lg:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-900 truncate whitespace-nowrap">
              {currentNavLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={startNewCampaign}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B7A5C] hover:bg-[#09634B] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {t.actions.newCampaign}
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 lg:px-8 py-6 lg:py-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              t={t}
              contactLists={contactLists}
              templates={templates}
              campaigns={campaigns}
              apiStatus={apiStatus}
              onNavigate={setActiveTab}
              onStartNewCampaign={startNewCampaign}
              onOpenCampaign={openExistingCampaign}
            />
          )}

          {activeTab === 'campaign' && (
            <CampaignWizard
              key={wizardInstanceKey}
              t={t}
              senderName={senderName}
              contactLists={contactLists}
              templates={templates}
              apiStatus={apiStatus}
              activeCampaign={activeCampaign}
              initialList={initialList}
              initialTemplate={initialTemplate}
              onSaveContactList={handleSaveContactList}
              onSaveTemplate={handleSaveTemplate}
              onSaveCampaign={handleSaveCampaign}
              onClearInitialProps={() => {
                setInitialList(null);
                setInitialTemplate(null);
              }}
            />
          )}

          {activeTab === 'contacts' && (
            <ContactsView
              t={t}
              contactLists={contactLists}
              onSaveList={handleSaveContactList}
              onDeleteList={handleDeleteContactList}
              onUseList={useListInCampaign}
            />
          )}

          {activeTab === 'templates' && (
            <TemplatesView
              t={t}
              templates={templates}
              onSaveTemplate={handleSaveTemplate}
              onDeleteTemplate={handleDeleteTemplate}
              onUseTemplate={useTemplateInCampaign}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              t={t}
              campaigns={campaigns}
              onOpenCampaign={openExistingCampaign}
              onDeleteCampaign={handleDeleteCampaign}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              t={t}
              language={language}
              senderName={senderName}
              apiStatus={apiStatus}
              onChangeLanguage={handleChangeLanguage}
              onChangeSenderName={handleChangeSenderName}
            />
          )}
        </main>
      </div>
    </div>
  );
}
