import { randomUUID } from 'crypto';
import { WebSocket, RawData } from 'ws';
import { IncomingMessage } from 'http';
import {
  createSession,
  destroySession,
  getPageContext,
  navigateTo,
} from './session-manager';

/**
 * Gère une connexion WebSocket entrante.
 * Cycle de vie : start_session → audio_chunk / user_message → end_session
 */
export async function handleWebSocket(
  ws: WebSocket,
  _req: IncomingMessage
): Promise<void> {
  let sessionId: string | null = null;

  function send(payload: object) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  ws.on('message', async (raw: RawData) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return send({ type: 'error', message: 'Message JSON invalide' });
    }

    switch (msg.type) {
      // ── Démarrer une session ────────────────────────────────────────────────
      case 'start_session': {
        try {
          sessionId = randomUUID();
          console.log(`[ws] Nouvelle session : ${sessionId}`);
          send({ type: 'status', status: 'starting' });

          // Démarre Chromium headless + boucle de captures JPEG
          await createSession(sessionId, (jpegBase64) => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'frame', data: jpegBase64 }));
            }
          });

          send({ type: 'session_ready', sessionId });
          send({ type: 'status', status: 'listening' });

          send({
            type: 'assistant_message',
            text: "Bonjour ! Dites-moi ce que vous voulez faire et j'ouvrirai le bon site pour vous.",
          });
        } catch (err) {
          const error = err as Error;
          console.error('[ws] Erreur création session:', error);
          send({ type: 'error', message: error.message });
        }
        break;
      }

      // ── Message texte de l'utilisateur ─────────────────────────────────────
      case 'user_message': {
        if (!sessionId) {
          return send({ type: 'error', message: 'Aucune session active.' });
        }
        const userText = (msg.text as string)?.trim();
        if (!userText) return;

        console.log(`[ws ${sessionId}] Utilisateur: "${userText}"`);
        send({ type: 'status', status: 'thinking' });

        const pageCtx = await getPageContext(sessionId).catch(() => '');

        // TODO : remplacer par l'appel à agent.ts + Gemini
        send({
          type: 'assistant_message',
          text: `(Agent Gemini non encore branché) Vous avez dit : "${userText}". Contexte page: ${pageCtx || 'vide'}`,
        });

        send({ type: 'status', status: 'listening' });
        break;
      }

      // ── Chunk audio (Gemini STT à brancher ici) ────────────────────────────
      case 'audio_chunk': {
        if (!sessionId) return;
        const dataLen = (msg.data as string)?.length ?? 0;
        console.log(`[ws ${sessionId}] Audio chunk reçu (${dataLen} chars base64)`);
        // TODO : transmettre à gemini-stt.ts
        break;
      }

      // ── Navigation manuelle ─────────────────────────────────────────────────
      case 'navigate': {
        if (!sessionId) return;
        try {
          await navigateTo(sessionId, msg.url as string);
          send({ type: 'agent_action', description: `Navigation vers ${msg.url}` });
        } catch (err) {
          send({ type: 'error', message: `Navigation échouée: ${(err as Error).message}` });
        }
        break;
      }

      // ── Fermer la session ───────────────────────────────────────────────────
      case 'end_session': {
        if (sessionId) {
          await destroySession(sessionId).catch(console.error);
          sessionId = null;
        }
        send({ type: 'status', status: 'idle' });
        break;
      }

      default:
        send({ type: 'error', message: `Type de message inconnu: ${msg.type}` });
    }
  });

  ws.on('close', async () => {
    console.log(`[ws] Connexion fermée${sessionId ? ` (session ${sessionId})` : ''}`);
    if (sessionId) {
      await destroySession(sessionId).catch(console.error);
    }
  });

  ws.on('error', (err: Error) => {
    console.error('[ws] Erreur WebSocket:', err.message);
  });
}
