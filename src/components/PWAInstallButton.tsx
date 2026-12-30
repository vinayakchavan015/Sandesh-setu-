import {Download, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {Language} from '../types';

interface PWAInstallButtonProps {
  language: Language;
  compact?: boolean;
}

export function PWAInstallButton({language, compact = false}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const isMarathi = language === 'mr';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B7A5C] hover:bg-[#09634B] text-white font-medium transition-colors whitespace-nowrap cursor-pointer ${
          compact ? 'w-full px-3 py-2 text-xs' : 'px-4 py-2 text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        {isMarathi ? 'ॲप इन्स्टॉल करा' : 'Install App'}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium transition-colors whitespace-nowrap cursor-pointer ${
          compact ? 'w-full px-3 py-2 text-xs' : 'px-3.5 py-2 text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0 text-[#0B7A5C]" />
        {isMarathi ? 'ॲप कसे इन्स्टॉल करावे' : 'Install App'}
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="SandeshSetu logo"
                  className="w-11 h-11 rounded-xl shrink-0"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {isMarathi ? 'संदेशसेतू इन्स्टॉल करा' : 'Install SandeshSetu'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isMarathi ? 'लोगोसह थेट होम स्क्रीनवर ठेवा' : 'Add to home screen with logo'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs text-slate-700 space-y-2 list-decimal pl-4 leading-relaxed">
                {isMarathi ? (
                  <>
                    <li>Safari मधील <strong>Share</strong> बटनावर टॅप करा.</li>
                    <li>खाली स्क्रोल करून <strong>Add to Home Screen</strong> निवडा.</li>
                    <li>वरती उजवीकडे <strong>Add</strong> दाबा — लोगो आपोआप दिसेल.</li>
                  </>
                ) : (
                  <>
                    <li>Tap the <strong>Share</strong> button in Safari toolbar.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> — the app icon will appear automatically.</li>
                  </>
                )}
              </ol>
            ) : (
              <ol className="text-xs text-slate-700 space-y-2 list-decimal pl-4 leading-relaxed">
                {isMarathi ? (
                  <>
                    <li>Chrome / Edge ब्राउझरमध्ये वरती उजव्या कोपऱ्यातील <strong>⋮</strong> मेनू उघडा.</li>
                    <li><strong>Install app</strong> किंवा <strong>Add to Home screen</strong> वर क्लिक करा.</li>
                    <li><strong>Install</strong> दाबल्यावर संदेशसेतू लोगो आपोआप तयार होईल.</li>
                  </>
                ) : (
                  <>
                    <li>Open the <strong>⋮</strong> menu in Chrome or Edge.</li>
                    <li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                    <li>Confirm <strong>Install</strong> to add the branded icon.</li>
                  </>
                )}
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2 text-xs font-medium text-white bg-[#0B7A5C] hover:bg-[#09634B] rounded-lg cursor-pointer"
            >
              {isMarathi ? 'समजले' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
