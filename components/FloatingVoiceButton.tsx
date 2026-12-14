'use client';

import { useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { useEmergencyMode } from '@/lib/emergencyMode';
import { useI18n } from '@/lib/i18n';
import { VoicePanel } from '@/components/voice/VoicePanel';

/** The floating microphone. All the behaviour lives in `VoicePanel` and the hooks under `lib/voice`. */
export function FloatingVoiceButton() {
  const { language } = useI18n();
  const { emergencyMode } = useEmergencyMode();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const label = language === 'fr' ? (emergencyMode ? 'Assistant d’urgence' : 'Assistant vocal') : (emergencyMode ? 'Emergency safety assistant' : 'Voice assistant');

  const close = () => {
    setOpen(false);
    // Give focus back to the button that opened the dialog.
    requestAnimationFrame(() => buttonRef.current?.focus());
  };

  return (
    <>
      {/* Small and tucked into the corner; the app shell leaves bottom padding so it never covers content. */}
      <div className="fixed bottom-3 right-3 z-30 sm:bottom-4 sm:right-4">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label={label}
          aria-haspopup="dialog"
          title={label}
          className={`flex h-12 w-12 items-center justify-center rounded-full border text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 ${emergencyMode ? 'border-red-700 bg-red-700 hover:bg-red-800' : 'border-[#1C1917] bg-[#1C1917] hover:bg-[#44403C]'}`}
        >
          <Mic className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      {open && <VoicePanel onClose={close} />}
    </>
  );
}
