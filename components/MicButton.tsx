'use client';

import { type AssistantStatus } from '@/types';

interface Props {
  isRecording: boolean;
  status: AssistantStatus;
  onClick: () => void;
  disabled?: boolean;
}

export default function MicButton({ isRecording, status, onClick, disabled }: Props) {
  const isThinking = status === 'thinking' || status === 'speaking' || status === 'acting';

  return (
    <button
      onClick={onClick}
      disabled={disabled || isThinking}
      aria-label={isRecording ? "Arrêter l'enregistrement" : 'Parler'}
      className={`
        relative flex items-center justify-center
        w-14 h-14 rounded-full transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
        ${isThinking
          ? 'bg-zinc-700 cursor-not-allowed opacity-50'
          : isRecording
          ? 'bg-red-500 hover:bg-red-600 scale-105 shadow-lg shadow-red-500/40'
          : 'bg-blue-600 hover:bg-blue-700 shadow-md'
        }
      `}
    >
      {isRecording && (
        <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-40" />
      )}

      {isRecording ? (
        // Icône stop
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-white" aria-hidden>
          <rect x="6" y="6" width="12" height="12" rx="1" />
        </svg>
      ) : (
        // Icône micro
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-white" aria-hidden>
          <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4z" />
          <path d="M19 10a1 1 0 0 0-2 0 5 5 0 0 1-10 0 1 1 0 0 0-2 0 7 7 0 0 0 6 6.92V19H9a1 1 0 0 0 0 2h6a1 1 0 0 0 0-2h-2v-2.08A7 7 0 0 0 19 10z" />
        </svg>
      )}
    </button>
  );
}
