'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { type AssistantStatus, type ChatMessage, type ServerMessage } from '@/types';

const WS_URL =
  typeof window !== 'undefined'
    ? `ws://${window.location.host}/ws`
    : 'ws://localhost:3000/ws';

interface UseAssistantWSReturn {
  isConnected: boolean;
  sessionId: string | null;
  latestFrame: string | null; // base64 JPEG, mis à jour à ~8fps
  status: AssistantStatus;
  messages: ChatMessage[];
  lastAction: string | undefined;
  startSession: () => void;
  sendAudioChunk: (base64: string) => void;
  sendUserMessage: (text: string) => void;
  endSession: () => void;
}

export function useAssistantWS(): UseAssistantWSReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [latestFrame, setLatestFrame] = useState<string | null>(null);
  const [status, setStatus] = useState<AssistantStatus>('idle');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastAction, setLastAction] = useState<string | undefined>(undefined);

  // ── Connexion WebSocket ──────────────────────────────────────────────────

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      console.log('[ws] Connecté');
    };

    ws.onclose = () => {
      setIsConnected(false);
      console.log('[ws] Déconnecté');
      // Tentative de reconnexion après 2s
      setTimeout(connect, 2000);
    };

    ws.onerror = (err) => {
      console.error('[ws] Erreur:', err);
    };

    ws.onmessage = async (event) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      switch (msg.type) {
        case 'session_ready':
          setSessionId(msg.sessionId);
          break;

        case 'frame':
          setLatestFrame(msg.data);
          break;

        case 'status':
          setStatus(msg.status);
          break;

        case 'transcript':
          setMessages((prev) => [
            ...prev,
            { role: 'user', text: msg.text, timestamp: Date.now() },
          ]);
          break;

        case 'assistant_message':
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', text: msg.text, timestamp: Date.now() },
          ]);
          break;

        case 'assistant_audio': {
          // Lecture via Web Audio API
          try {
            const binary = atob(msg.audio);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            const ctx = new AudioContext();
            const buffer = await ctx.decodeAudioData(bytes.buffer);
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            source.onended = () => setStatus('listening');
            source.start();
            setStatus('speaking');
          } catch (e) {
            console.error('[ws] Erreur lecture audio TTS:', e);
          }
          break;
        }

        case 'agent_action':
          setLastAction(msg.description);
          setTimeout(() => setLastAction(undefined), 4000);
          break;

        case 'task_done':
          setStatus('done');
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', text: `✅ ${msg.summary}`, timestamp: Date.now() },
          ]);
          break;

        case 'error':
          setStatus('error');
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', text: `⚠️ ${msg.message}`, timestamp: Date.now() },
          ]);
          break;
      }
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  // ── Actions ──────────────────────────────────────────────────────────────

  const send = useCallback((payload: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const startSession = useCallback(() => {
    setMessages([]);
    setLatestFrame(null);
    setSessionId(null);
    setLastAction(undefined);
    send({ type: 'start_session' });
  }, [send]);

  const sendAudioChunk = useCallback(
    (base64: string) => send({ type: 'audio_chunk', data: base64 }),
    [send]
  );

  const sendUserMessage = useCallback(
    (text: string) => send({ type: 'user_message', text }),
    [send]
  );

  const endSession = useCallback(() => {
    send({ type: 'end_session' });
    setSessionId(null);
    setLatestFrame(null);
    setStatus('idle');
  }, [send]);

  return {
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
  };
}
