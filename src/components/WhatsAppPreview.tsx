import {CheckCheck, ChevronLeft, ChevronRight, Phone, User} from 'lucide-react';
import type {Translations} from '../i18n';
import {formatPhoneDisplay} from '../utils/phone';
import {renderWhatsAppFormattedText} from '../utils/template';

interface WhatsAppPreviewProps {
  t: Translations;
  senderName: string;
  recipientName: string;
  recipientPhone: string;
  countryCode: string;
  messageText: string;
  rowIndex: number;
  totalRows: number;
  onPrev?: () => void;
  onNext?: () => void;
}

export function WhatsAppPreview({
  t,
  senderName,
  recipientName,
  recipientPhone,
  countryCode,
  messageText,
  rowIndex,
  totalRows,
  onPrev,
  onNext,
}: WhatsAppPreviewProps) {
  const timeLabel = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{t.wizard.previewTitle}</h3>
          <p className="text-xs text-slate-500 tabular-nums">
            {totalRows > 0
              ? `${t.wizard.previewRowLabel} ${rowIndex + 1} / ${totalRows}`
              : senderName}
          </p>
        </div>
        {totalRows > 1 && onPrev && onNext && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrev}
              disabled={rowIndex <= 0}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Previous recipient"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={rowIndex >= totalRows - 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Next recipient"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Simulated WhatsApp phone viewport */}
      <div className="flex flex-col flex-1 min-h-[420px]">
        <div className="flex items-center gap-3 px-4 py-3 bg-[#075E54] text-white">
          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">{recipientName || senderName}</p>
            <p className="text-[11px] text-emerald-100 font-mono tabular-nums truncate">
              {recipientPhone ? formatPhoneDisplay(recipientPhone, countryCode) : '+91 —'}
            </p>
          </div>
          <Phone className="w-4 h-4 text-emerald-100 shrink-0" />
        </div>

        <div className="wa-chat-wallpaper flex-1 p-4 overflow-y-auto max-h-[420px]">
          <div className="text-center mb-3">
            <span className="inline-block text-[11px] text-slate-600 bg-white/80 px-2.5 py-1 rounded-md">
              {senderName}
            </span>
          </div>

          {messageText.trim() ? (
            <div className="ml-auto max-w-[92%] bg-[#DCF8C6] text-slate-900 rounded-xl rounded-tr-sm px-3.5 py-2.5 shadow-sm">
              <div className="text-[13.5px] leading-relaxed break-words">
                {renderWhatsAppFormattedText(messageText)}
              </div>
              <div className="flex items-center justify-end gap-1 mt-1.5 text-[10px] text-slate-600 tabular-nums">
                <span>{timeLabel}</span>
                <CheckCheck className="w-3.5 h-3.5 text-sky-600" />
              </div>
            </div>
          ) : (
            <div className="bg-white/90 text-slate-500 text-xs rounded-lg p-3 text-center">
              {t.wizard.messageLabel}…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
