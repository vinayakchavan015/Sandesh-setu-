import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  MessageSquare,
  Pause,
  Phone,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  SkipForward,
  Square,
  Trash2,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {Translations} from '../i18n';
import type {
  CampaignRecord,
  RecipientRecord,
  SendStatus,
  SendingMode,
  WhatsAppApiStatus,
} from '../types';
import {exportBlockedFollowUpReport, exportCampaignReport} from '../utils/excel';
import {
  buildCallLink,
  buildSmsLink,
  buildWhatsAppLink,
  formatPhoneDisplay,
} from '../utils/phone';
import {formatINR, guessColumnByKeywords, renderTemplateMessage} from '../utils/template';

interface DispatchRunnerProps {
  t: Translations;
  campaign: CampaignRecord;
  apiStatus: WhatsAppApiStatus;
  onBack: () => void;
  onUpdateCampaign: (updated: CampaignRecord) => void;
  onNewCampaign: () => void;
}

export function DispatchRunner({
  t,
  campaign,
  apiStatus,
  onBack,
  onUpdateCampaign,
  onNewCampaign,
}: DispatchRunnerProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | SendStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState<number>(0);
  const [cooldownTotal, setCooldownTotal] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const soundEnabledRef = useRef<boolean>(true);
  soundEnabledRef.current = soundEnabled;
  const prevCooldownRef = useRef<number>(0);

  // Cloud API auto-sender state
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [apiNextDelay, setApiNextDelay] = useState(0);
  const stopFlagRef = useRef(false);
  const pauseFlagRef = useRef(false);

  const validRecipients = useMemo(
    () => campaign.recipients.filter((r) => r.isValid && !r.isDuplicate),
    [campaign.recipients],
  );

  const sentCount = validRecipients.filter((r) => r.status === 'sent').length;
  const blockedCount = validRecipients.filter((r) => r.status === 'blocked').length;
  const skippedCount = validRecipients.filter((r) => r.status === 'skipped').length;
  const failedCount = validRecipients.filter((r) => r.status === 'failed').length;
  const pendingRecipients = validRecipients.filter((r) => r.status === 'pending');
  const blockedArrears = validRecipients
    .filter((r) => r.status === 'blocked')
    .reduce((sum, r) => sum + (r.amount ?? 0), 0);
  const totalArrears = validRecipients.reduce((sum, r) => sum + (r.amount ?? 0), 0);
  const progressPct =
    validRecipients.length > 0
      ? Math.round(
          ((sentCount + blockedCount + skippedCount + failedCount) / validRecipients.length) * 100,
        )
      : 0;

  const avgDelay = Math.max(1, Math.round((campaign.minDelaySec + campaign.maxDelaySec) / 2));
  const estMinutes = Math.max(1, Math.ceil((pendingRecipients.length * avgDelay) / 60));

  const currentRecipient = pendingRecipients[0] || null;
  const meterIdColumn = useMemo(
    () =>
      guessColumnByKeywords(campaign.columns, [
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
    [campaign.columns],
  );

  const filteredTable = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return validRecipients.filter((r) => {
      if (filterStatus !== 'all' && r.status !== filterStatus) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.phone.includes(q) ||
        Object.values(r.row).some((val) => String(val).toLowerCase().includes(q))
      );
    });
  }, [validRecipients, filterStatus, searchQuery]);

  function playReadyChime() {
    if (!soundEnabledRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
      window.setTimeout(() => {
        void ctx.close();
      }, 600);
    } catch {
      // Ignore if browser blocks audio playback
    }
  }

  // Direct-mode cooldown visual timer
  useEffect(() => {
    if (prevCooldownRef.current > 0 && cooldownLeft === 0) {
      playReadyChime();
    }
    prevCooldownRef.current = cooldownLeft;
  }, [cooldownLeft]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownLeft]);

  useEffect(() => {
    return () => {
      stopFlagRef.current = true;
    };
  }, []);

  function getPersonalizedMessage(rec: RecipientRecord): string {
    return renderTemplateMessage(campaign.messageTemplate, rec.row, {
      phone: rec.rawPhone,
      name: rec.name,
      amount: rec.rawAmount,
    });
  }

  function updateRecipientStatus(
    id: string,
    status: SendStatus,
    extra: {
      messageId?: string;
      errorMessage?: string;
      followUpChannel?: 'whatsapp' | 'sms' | 'call';
    } = {},
    triggerCooldown = false,
  ) {
    const now = new Date().toISOString();
    const updatedRecipients = campaign.recipients.map((r) =>
      r.id === id
        ? {
            ...r,
            status,
            followUpChannel: extra.followUpChannel ?? r.followUpChannel,
            sentAt: status === 'sent' ? now : r.sentAt,
            messageId: extra.messageId ?? r.messageId,
            errorMessage: extra.errorMessage,
          }
        : r,
    );

    const remainingPending = updatedRecipients.filter(
      (r) => r.isValid && !r.isDuplicate && r.status === 'pending',
    ).length;

    const updated: CampaignRecord = {
      ...campaign,
      recipients: updatedRecipients,
      updatedAt: now,
      completedAt: remainingPending === 0 ? now : undefined,
    };
    onUpdateCampaign(updated);

    if (triggerCooldown && status === 'sent' && remainingPending > 0) {
      const span = Math.max(0, campaign.maxDelaySec - campaign.minDelaySec);
      const randomDelay = campaign.minDelaySec + Math.floor(Math.random() * (span + 1));
      setCooldownTotal(randomDelay);
      setCooldownLeft(randomDelay);
    }

    return updated;
  }

  function handleModeChange(mode: SendingMode) {
    if (isAutoRunning) return;
    onUpdateCampaign({...campaign, mode, updatedAt: new Date().toISOString()});
  }

  function handleDelayPreset(minDelaySec: number, maxDelaySec: number) {
    onUpdateCampaign({
      ...campaign,
      minDelaySec,
      maxDelaySec,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleMetaTemplateUpdate(
    patch: Partial<Pick<CampaignRecord, 'metaTemplateName' | 'metaTemplateLang' | 'metaTemplateVars'>>,
  ) {
    onUpdateCampaign({
      ...campaign,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleCopyMessage(rec: RecipientRecord) {
    const text = getPersonalizedMessage(rec);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(rec.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  function handleResetQueue() {
    if (isAutoRunning) return;
    const reset = campaign.recipients.map((r) => ({
      ...r,
      status: 'pending' as SendStatus,
      followUpChannel: undefined,
      sentAt: undefined,
      errorMessage: undefined,
    }));
    setCooldownLeft(0);
    setCooldownTotal(0);
    onUpdateCampaign({
      ...campaign,
      recipients: reset,
      completedAt: undefined,
      updatedAt: new Date().toISOString(),
    });
  }

  async function startCloudApiDispatch() {
    if (!apiStatus.configured || isAutoRunning) return;
    stopFlagRef.current = false;
    pauseFlagRef.current = false;
    setIsAutoRunning(true);
    setIsPaused(false);

    let workingCampaign = campaign;

    for (let i = 0; i < workingCampaign.recipients.length; i += 1) {
      if (stopFlagRef.current) break;

      const rec = workingCampaign.recipients[i];
      if (!rec.isValid || rec.isDuplicate || rec.status !== 'pending') {
        continue;
      }

      while (pauseFlagRef.current && !stopFlagRef.current) {
        await new Promise((resolve) => window.setTimeout(resolve, 400));
      }
      if (stopFlagRef.current) break;

      const personalized = renderTemplateMessage(workingCampaign.messageTemplate, rec.row, {
        phone: rec.rawPhone,
        name: rec.name,
        amount: rec.rawAmount,
      });

      const tplName = (workingCampaign.metaTemplateName || '').trim();
      const tplLang = (workingCampaign.metaTemplateLang || 'mr').trim() || 'mr';
      const tplVars = (workingCampaign.metaTemplateVars || []).map((col) => {
        if (!col) return '-';
        if (col === '__NAME__') return rec.name || '-';
        if (col === '__AMOUNT__') return rec.rawAmount || (rec.amount !== null ? String(rec.amount) : '-');
        if (col === '__PHONE__') return rec.rawPhone || rec.phone;
        return String(rec.row[col] ?? '-').trim() || '-';
      });

      try {
        const res = await fetch('/api/whatsapp/send', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            to: rec.phone,
            message: personalized,
            countryCode: workingCampaign.countryCode,
            ...(tplName
              ? {
                  templateName: tplName,
                  templateLang: tplLang,
                  templateParams: tplVars,
                }
              : {}),
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          messageId?: string;
          message?: string;
        };

        if (res.ok && data.ok) {
          workingCampaign = {
            ...workingCampaign,
            updatedAt: new Date().toISOString(),
            recipients: workingCampaign.recipients.map((item) =>
              item.id === rec.id
                ? {
                    ...item,
                    status: 'sent',
                    sentAt: new Date().toISOString(),
                    messageId: data.messageId,
                    errorMessage: undefined,
                  }
                : item,
            ),
          };
        } else {
          workingCampaign = {
            ...workingCampaign,
            updatedAt: new Date().toISOString(),
            recipients: workingCampaign.recipients.map((item) =>
              item.id === rec.id
                ? {
                    ...item,
                    status: 'failed',
                    errorMessage: data.message || 'Send failed',
                  }
                : item,
            ),
          };
        }
      } catch {
        workingCampaign = {
          ...workingCampaign,
          updatedAt: new Date().toISOString(),
          recipients: workingCampaign.recipients.map((item) =>
            item.id === rec.id
              ? {
                  ...item,
                  status: 'failed',
                  errorMessage: 'Network error',
                }
              : item,
          ),
        };
      }

      onUpdateCampaign(workingCampaign);

      const hasMorePending = workingCampaign.recipients.some(
        (item, idx) => idx > i && item.isValid && !item.isDuplicate && item.status === 'pending',
      );
      if (hasMorePending && !stopFlagRef.current) {
        const span = Math.max(0, workingCampaign.maxDelaySec - workingCampaign.minDelaySec);
        const delaySec =
          workingCampaign.minDelaySec + Math.floor(Math.random() * (span + 1));
        for (let s = delaySec; s > 0; s -= 1) {
          if (stopFlagRef.current) break;
          while (pauseFlagRef.current && !stopFlagRef.current) {
            await new Promise((resolve) => window.setTimeout(resolve, 400));
          }
          setApiNextDelay(s);
          await new Promise((resolve) => window.setTimeout(resolve, 1000));
        }
        setApiNextDelay(0);
      }
    }

    setIsAutoRunning(false);
    setIsPaused(false);
    setApiNextDelay(0);
  }

  return (
    <div className="space-y-6">
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{t.wizard.valid}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {validRecipients.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{t.wizard.status.sent}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {sentCount} / {validRecipients.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{t.wizard.totalArrears}</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {totalArrears > 0 ? formatINR(totalArrears) : '—'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">{t.wizard.estTime}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {pendingRecipients.length > 0 ? `${estMinutes} ${t.wizard.minutes}` : '0'}
          </p>
        </div>
      </div>

      {/* Mode & Anti-Ban Settings */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handleModeChange('direct_queue')}
            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
              campaign.mode === 'direct_queue'
                ? 'border-[#0B7A5C] bg-emerald-50/50'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <p className="text-sm font-semibold text-slate-900">{t.wizard.modeDirectTitle}</p>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {t.wizard.modeDirectDesc}
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange('cloud_api')}
            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
              campaign.mode === 'cloud_api'
                ? 'border-[#0B7A5C] bg-emerald-50/50'
                : 'border-slate-200 hover:border-slate-300 bg-white'
            }`}
          >
            <p className="text-sm font-semibold text-slate-900">{t.wizard.modeApiTitle}</p>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.wizard.modeApiDesc}</p>
          </button>
        </div>

        {/* Anti-ban interval presets */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <Clock className="w-4 h-4 text-slate-500" />
            <span>{t.wizard.antiBanTitle}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              {min: 30, max: 30, label: `30 ${t.wizard.seconds}`},
              {min: 60, max: 60, label: `60 ${t.wizard.seconds}`},
              {min: 15, max: 30, label: `15–30 ${t.wizard.seconds}`},
              {min: 10, max: 20, label: `10–20 ${t.wizard.seconds}`},
            ].map((preset) => {
              const active =
                campaign.minDelaySec === preset.min && campaign.maxDelaySec === preset.max;
              return (
                <button
                  key={`${preset.min}-${preset.max}`}
                  type="button"
                  onClick={() => handleDelayPreset(preset.min, preset.max)}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B7A5C] text-white border-[#0B7A5C]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <label className="inline-flex items-center gap-1.5 pl-1 text-xs text-slate-600">
              <span>{t.wizard.fixedSecLabel}</span>
              <input
                type="number"
                min={5}
                max={300}
                value={campaign.minDelaySec === campaign.maxDelaySec ? campaign.minDelaySec : ''}
                placeholder="30"
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isFinite(val)) return;
                  const clamped = Math.max(5, Math.min(300, Math.round(val)));
                  handleDelayPreset(clamped, clamped);
                }}
                className="w-16 px-2 py-1 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C]"
              />
            </label>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
            <span>{campaign.name}</span>
            <span className="font-mono font-medium">{progressPct}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0B7A5C] transition-all duration-300"
              style={{width: `${progressPct}%`}}
            />
          </div>
        </div>
      </div>

      {/* Active Dispatch Area */}
      {pendingRecipients.length === 0 ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-8 text-center space-y-3">
          <CheckCircle2 className="w-9 h-9 text-emerald-700 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900">{t.wizard.allDoneTitle}</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">{t.wizard.allDoneDesc}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => exportCampaignReport(campaign, 'xlsx')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B7A5C] hover:bg-[#09634B] text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {t.actions.exportExcel}
            </button>
            <button
              type="button"
              onClick={handleResetQueue}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.actions.resetQueue}
            </button>
          </div>
        </div>
      ) : campaign.mode === 'cloud_api' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          {!apiStatus.configured ? (
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <div className="space-y-2">
                <p>{t.wizard.apiNotConfiguredNote}</p>
                <button
                  type="button"
                  onClick={() => handleModeChange('direct_queue')}
                  className="text-xs font-semibold text-[#0B7A5C] hover:underline cursor-pointer"
                >
                  {t.wizard.modeDirectTitle} →
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {t.wizard.modeApiTitle}
                  </p>
                  <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                    {apiNextDelay > 0
                      ? `${t.wizard.pacingWait}: ${apiNextDelay} ${t.wizard.seconds}`
                      : `${pendingRecipients.length} ${t.wizard.status.pending} · ${
                          campaign.minDelaySec === campaign.maxDelaySec
                            ? `${campaign.minDelaySec} ${t.wizard.seconds}`
                            : `${campaign.minDelaySec}–${campaign.maxDelaySec} ${t.wizard.seconds}`
                        }`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!isAutoRunning ? (
                    <button
                      type="button"
                      onClick={() => void startCloudApiDispatch()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B7A5C] hover:bg-[#09634B] text-white text-sm font-medium rounded-lg cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      {t.actions.startAutoSend}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !pauseFlagRef.current;
                          pauseFlagRef.current = next;
                          setIsPaused(next);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium rounded-lg cursor-pointer"
                      >
                        {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        {isPaused ? t.actions.resume : t.actions.pause}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          stopFlagRef.current = true;
                          setIsAutoRunning(false);
                          setIsPaused(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-lg cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                        {t.actions.stop}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Optional Approved Meta Template mapping */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-slate-800">{t.wizard.apiTemplateTitle}</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{t.wizard.apiTemplateHint}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {t.wizard.apiTemplateName}
                    </label>
                    <input
                      type="text"
                      value={campaign.metaTemplateName || ''}
                      onChange={(e) =>
                        handleMetaTemplateUpdate({metaTemplateName: e.target.value})
                      }
                      placeholder="arrears_reminder"
                      disabled={isAutoRunning}
                      className="w-full px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C] disabled:bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {t.wizard.apiTemplateLang}
                    </label>
                    <input
                      type="text"
                      value={campaign.metaTemplateLang || 'mr'}
                      onChange={(e) =>
                        handleMetaTemplateUpdate({metaTemplateLang: e.target.value})
                      }
                      placeholder="mr / en_US"
                      disabled={isAutoRunning}
                      className="w-full px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C] disabled:bg-slate-50"
                    />
                  </div>
                </div>
                {(campaign.metaTemplateName || '').trim() && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-600">
                        {t.wizard.apiTemplateVars}
                      </span>
                      <button
                        type="button"
                        disabled={isAutoRunning}
                        onClick={() =>
                          handleMetaTemplateUpdate({
                            metaTemplateVars: [...(campaign.metaTemplateVars || []), ''],
                          })
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0B7A5C] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3" />
                        {t.wizard.apiTemplateAddVar}
                      </button>
                    </div>
                    {(campaign.metaTemplateVars || []).map((colVal, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-slate-500 w-10 shrink-0">
                          {`{{${idx + 1}}}`}
                        </span>
                        <select
                          value={colVal}
                          disabled={isAutoRunning}
                          onChange={(e) => {
                            const next = [...(campaign.metaTemplateVars || [])];
                            next[idx] = e.target.value;
                            handleMetaTemplateUpdate({metaTemplateVars: next});
                          }}
                          className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:border-[#0B7A5C]"
                        >
                          <option value="">{t.wizard.optionalNone}</option>
                          <option value="__NAME__">{t.wizard.nameCol}</option>
                          <option value="__AMOUNT__">{t.wizard.amountCol}</option>
                          <option value="__PHONE__">{t.wizard.phoneCol}</option>
                          {campaign.columns.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={isAutoRunning}
                          onClick={() => {
                            const next = (campaign.metaTemplateVars || []).filter(
                              (_, i) => i !== idx,
                            );
                            handleMetaTemplateUpdate({metaTemplateVars: next});
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        currentRecipient && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs font-medium text-slate-500">{t.wizard.currentRecipient}</p>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-0.5">
                  <h3 className="text-lg font-bold text-slate-900">
                    {currentRecipient.name || formatPhoneDisplay(currentRecipient.phone, campaign.countryCode)}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {formatPhoneDisplay(currentRecipient.phone, campaign.countryCode)}
                  </span>
                </div>
                {meterIdColumn && currentRecipient.row[meterIdColumn] && (
                  <p className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                    {t.wizard.consumerNoLabel}: {currentRecipient.row[meterIdColumn]}
                  </p>
                )}
              </div>
              {currentRecipient.amount !== null && (
                <div className="sm:text-right">
                  <p className="text-xs text-slate-500">{t.wizard.totalArrears}</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-red-700">
                    {formatINR(currentRecipient.amount)}
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 rounded-lg bg-[#DCF8C6]/50 border border-emerald-200/70 text-sm whitespace-pre-wrap leading-relaxed text-slate-900">
              {getPersonalizedMessage(currentRecipient)}
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                <div className="flex items-center gap-2">
                  {cooldownLeft > 0 ? (
                    <span className="text-amber-700 font-semibold font-mono">
                      {t.wizard.pacingWait}: {cooldownLeft} {t.wizard.seconds}
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-semibold">{t.wizard.pacingReady}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {soundEnabled ? (
                    <Bell className="w-3.5 h-3.5 text-[#0B7A5C]" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  {t.wizard.soundAlert}
                </button>
              </div>

              {cooldownLeft > 0 && cooldownTotal > 0 && (
                <div className="w-full h-1.5 bg-amber-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-1000 ease-linear"
                    style={{
                      width: `${Math.max(0, Math.min(100, ((cooldownTotal - cooldownLeft) / cooldownTotal) * 100))}%`,
                    }}
                  />
                </div>
              )}

              <p className="text-[11px] text-slate-500 leading-relaxed">{t.wizard.directAutoHint}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={buildWhatsAppLink(
                    currentRecipient.phone,
                    getPersonalizedMessage(currentRecipient),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    window.setTimeout(() => {
                      updateRecipientStatus(currentRecipient.id, 'sent', {}, true);
                    }, 150);
                  }}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    cooldownLeft > 0
                      ? 'bg-slate-600 hover:bg-slate-700'
                      : 'bg-[#0B7A5C] hover:bg-[#09634B] ring-2 ring-emerald-200'
                  }`}
                >
                  <Send className="w-4 h-4" />
                  {t.actions.sendAndNext}
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <button
                  type="button"
                  onClick={() => updateRecipientStatus(currentRecipient.id, 'sent', {}, true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {t.actions.markSentNext}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyMessage(currentRecipient)}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg cursor-pointer"
                >
                  {copiedId === currentRecipient.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      {t.actions.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      {t.actions.copyMessage}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => updateRecipientStatus(currentRecipient.id, 'blocked')}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-white border border-red-200 hover:bg-red-50 text-red-700 text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {t.actions.markBlocked}
                </button>

                <button
                  type="button"
                  onClick={() => updateRecipientStatus(currentRecipient.id, 'skipped')}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium rounded-lg cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  {t.actions.skip}
                </button>
              </div>
            </div>

            {/* Direct SMS & Call fallback shortcuts */}
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 text-xs">
              <a
                href={buildSmsLink(
                  currentRecipient.phone,
                  getPersonalizedMessage(currentRecipient),
                )}
                className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#0B7A5C] font-medium"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {t.actions.sendSms}
              </a>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <a
                href={buildCallLink(currentRecipient.phone)}
                className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#0B7A5C] font-medium"
              >
                <Phone className="w-3.5 h-3.5" />
                {t.actions.callCustomer}
              </a>
            </div>
          </div>
        )
      )}

      {/* Blocked / No-WhatsApp Follow-up Panel */}
      {blockedCount > 0 && (
        <div className="bg-red-50/60 border border-red-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-red-900">
              {t.wizard.blockedFollowUpTitle} ({blockedCount})
              {blockedArrears > 0 && (
                <span className="ml-2 font-mono tabular-nums text-red-700">
                  · {formatINR(blockedArrears)}
                </span>
              )}
            </p>
            <p className="text-xs text-red-800/80 max-w-2xl leading-relaxed">
              {t.wizard.blockedFollowUpDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFilterStatus('blocked')}
              className="px-3 py-2 text-xs font-medium bg-white border border-red-200 text-red-800 hover:bg-red-50 rounded-lg cursor-pointer whitespace-nowrap"
            >
              {t.wizard.showBlockedOnly}
            </button>
            <button
              type="button"
              onClick={() => exportBlockedFollowUpReport(campaign)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-red-700 hover:bg-red-800 text-white rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {t.actions.exportBlocked}
            </button>
          </div>
        </div>
      )}

      {/* Full Queue Table & Export */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {(['all', 'pending', 'sent', 'blocked', 'skipped', 'failed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filterStatus === status
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'all' ? t.history.filterAll : t.wizard.status[status]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.wizard.searchPlaceholder}
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C] w-48"
              />
            </div>
            <button
              type="button"
              onClick={() => exportCampaignReport(campaign, 'xlsx')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t.actions.exportExcel}
            </button>
            <button
              type="button"
              onClick={() => exportCampaignReport(campaign, 'csv')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
            >
              {t.actions.exportCsv}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
              <tr>
                <th className="py-2.5 px-4 font-medium">#</th>
                <th className="py-2.5 px-4 font-medium">{t.wizard.nameCol}</th>
                <th className="py-2.5 px-4 font-medium">{t.wizard.phoneCol}</th>
                <th className="py-2.5 px-4 font-medium text-right">{t.wizard.amountCol}</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTable.map((rec, i) => {
                const msg = getPersonalizedMessage(rec);
                const waUrl = buildWhatsAppLink(rec.phone, msg);
                const smsUrl = buildSmsLink(rec.phone, msg);
                const callUrl = buildCallLink(rec.phone);
                const statusColor =
                  rec.status === 'sent'
                    ? 'text-emerald-700'
                    : rec.status === 'failed' || rec.status === 'blocked'
                      ? 'text-red-700'
                      : rec.status === 'skipped'
                        ? 'text-slate-500'
                        : 'text-amber-700';

                return (
                  <tr key={rec.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-400">{i + 1}</td>
                    <td className="py-2.5 px-4 text-slate-900 font-medium max-w-[220px]">
                      <span className="block truncate">{rec.name || '—'}</span>
                      {meterIdColumn && rec.row[meterIdColumn] && (
                        <span className="block text-[11px] font-mono tabular-nums text-slate-500 truncate">
                          {t.wizard.consumerNoLabel}: {rec.row[meterIdColumn]}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatPhoneDisplay(rec.phone, campaign.countryCode)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {rec.amount !== null ? formatINR(rec.amount) : '—'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={`font-medium ${statusColor}`}>
                        {t.wizard.status[rec.status]}
                      </span>
                      {rec.followUpChannel && (
                        <span className="ml-1.5 text-[11px] text-slate-500 uppercase">
                          · {rec.followUpChannel}
                        </span>
                      )}
                      {rec.errorMessage && (
                        <p className="text-[11px] text-red-600 mt-0.5 max-w-[180px] truncate">
                          {rec.errorMessage}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-[#0B7A5C] hover:underline"
                        >
                          WhatsApp
                        </a>
                        <a
                          href={smsUrl}
                          onClick={() =>
                            updateRecipientStatus(rec.id, 'sent', {followUpChannel: 'sms'})
                          }
                          className="text-xs font-medium text-slate-700 hover:text-[#0B7A5C] hover:underline"
                        >
                          SMS
                        </a>
                        <a
                          href={callUrl}
                          onClick={() =>
                            updateRecipientStatus(rec.id, 'sent', {followUpChannel: 'call'})
                          }
                          className="text-xs font-medium text-slate-700 hover:text-[#0B7A5C] hover:underline"
                        >
                          {t.actions.callCustomer}
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            updateRecipientStatus(
                              rec.id,
                              rec.status === 'blocked' ? 'pending' : 'blocked',
                            )
                          }
                          className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                        >
                          {rec.status === 'blocked' ? t.wizard.status.pending : t.actions.markBlocked}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom footer actions */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.actions.back}
        </button>

        <button
          type="button"
          onClick={onNewCampaign}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0B7A5C] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer"
        >
          {t.actions.newCampaign}
        </button>
      </div>
    </div>
  );
}
