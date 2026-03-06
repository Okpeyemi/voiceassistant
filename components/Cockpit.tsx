'use client';

import { useRef, useState } from 'react';
import ScreenView from './ScreenView';
import ChatPanel from './ChatPanel';
import MicButton from './MicButton';
import StatusBar from './StatusBar';
import StartScreen from './StartScreen';
import { useAssistantWS } from '@/hooks/useAssistantWS';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';

export default function Cockpit() {
  const {
    isConnected,
    sessionId,
    latestFrame,
    status,
    messages,
    lastAction,
    startSession,
    sendAudioChunk,
    sendUserMessage,
    endSession,
  } = useAssistantWS();

  const [textInput, setTextInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Micro 100 % manuel : l'utilisateur appuie pour parler, relâche pour arrêter
  const { isRecording, startRecording, stopRecording } = useVoiceRecorder(sendAudioChunk);

  const isStarting = status === 'starting';
  const hasSession = !!sessionId;

  function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    const txt = textInput.trim();
    if (!txt) return;
    sendUserMessage(txt);
    setTextInput('');
  }

  if (!hasSession) {
    return (
      <StartScreen
        onStart={startSession}
        isConnected={isConnected}
        isStarting={isStarting}
      />
    );
  }

  return (
    <div
      className="cockpit"
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0,1fr) 360px',
        height: '100dvh',
        background: '#09090b',
      }}
    >
      {/* ── Colonne gauche : stream vidéo ── */}
      <div className="relative flex flex-col">
        <header className="flex items-center justify-between px-4 py-2 bg-zinc-900/80 backdrop-blur border-b border-zinc-800">
          <span className="text-sm font-medium text-zinc-300">🎙 Voice Form Assistant</span>
          <button
            onClick={endSession}
            className="text-xs text-zinc-500 hover:text-red-400 transition-colors"
          >
            Terminer la session
          </button>
        </header>

        <div className="flex-1 overflow-hidden">
          <ScreenView frame={latestFrame} />
        </div>
      </div>

      {/* ── Colonne droite : chat + micro ── */}
      <div
        className="flex flex-col border-l border-zinc-800"
        style={{ background: '#111113' }}
      >
        {/* Historique de conversation */}
        <ChatPanel messages={messages} />

        {/* Zone de saisie texte */}
        <form onSubmit={handleTextSubmit} className="flex gap-2 px-3 pt-2 pb-1">
          <input
            ref={inputRef}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Ou tapez un message…"
            className="flex-1 rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={!textInput.trim()}
            className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-30 text-white text-sm font-medium transition-colors"
          >
            →
          </button>
        </form>

        {/* Bouton micro + statut */}
        <div className="flex flex-col items-center py-3 gap-2">
          <MicButton
            isRecording={isRecording}
            status={status}
            onClick={() => {
              isRecording ? stopRecording() : startRecording();
            }}
          />
          <span className="text-xs text-zinc-500">
            {isRecording ? 'Relâchez pour envoyer' : 'Appuyez pour parler'}
          </span>
        </div>

        <StatusBar status={status} lastAction={lastAction} />
      </div>

      {/* ── Responsive mobile ── */}
      <style>{`
        @media (max-width: 768px) {
          .cockpit {
            grid-template-columns: 1fr !important;
            grid-template-rows: 45dvh 1fr;
          }
        }
      `}</style>
    </div>
  );
}
