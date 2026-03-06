'use client';

import { type AssistantStatus } from '@/types';

const STATUS_LABELS: Record<AssistantStatus, string> = {
  idle:     'En veille',
  starting: 'Démarrage…',
  listening:'Écoute en cours…',
  thinking: 'Réflexion…',
  speaking: 'L\'assistant parle…',
  acting:   'Action en cours…',
  done:     'Terminé',
  error:    'Erreur',
};

const STATUS_COLORS: Record<AssistantStatus, string> = {
  idle:     'bg-zinc-600',
  starting: 'bg-yellow-500 animate-pulse',
  listening:'bg-green-500 animate-pulse',
  thinking: 'bg-blue-500 animate-pulse',
  speaking: 'bg-purple-500 animate-pulse',
  acting:   'bg-orange-500 animate-pulse',
  done:     'bg-green-600',
  error:    'bg-red-600',
};

interface Props {
  status: AssistantStatus;
  lastAction?: string;
}

export default function StatusBar({ status, lastAction }: Props) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-zinc-900 border-t border-zinc-800">
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_COLORS[status]}`} />
      <span className="text-xs text-zinc-400 truncate">
        {lastAction ?? STATUS_LABELS[status]}
      </span>
    </div>
  );
}
