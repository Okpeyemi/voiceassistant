// ── Messages WebSocket Client → Serveur ─────────────────────────────────────

export interface WsStartSession {
  type: 'start_session';
}

export interface WsAudioChunk {
  type: 'audio_chunk';
  data: string; // base64 WebM audio
}

export interface WsUserMessage {
  type: 'user_message';
  text: string;
}

export interface WsEndSession {
  type: 'end_session';
}

export type ClientMessage =
  | WsStartSession
  | WsAudioChunk
  | WsUserMessage
  | WsEndSession;

// ── Messages WebSocket Serveur → Client ─────────────────────────────────────

export interface WsSessionReady {
  type: 'session_ready';
  sessionId: string;
}

export interface WsFrame {
  type: 'frame';
  data: string; // base64 JPEG
}

export interface WsTranscript {
  type: 'transcript';
  text: string;
  detectedLanguage?: string;
}

export interface WsAssistantMessage {
  type: 'assistant_message';
  text: string;
}

export interface WsAssistantAudio {
  type: 'assistant_audio';
  audio: string; // base64 MP3/WAV
  mimeType: string;
}

export interface WsAgentAction {
  type: 'agent_action';
  description: string;
}

export interface WsTaskDone {
  type: 'task_done';
  summary: string;
}

export interface WsError {
  type: 'error';
  message: string;
}

export interface WsStatus {
  type: 'status';
  status: AssistantStatus;
}

export type ServerMessage =
  | WsSessionReady
  | WsFrame
  | WsTranscript
  | WsAssistantMessage
  | WsAssistantAudio
  | WsAgentAction
  | WsTaskDone
  | WsError
  | WsStatus;

// ── Agent ────────────────────────────────────────────────────────────────────

export type AgentAction =
  | 'none'
  | 'fill'
  | 'click'
  | 'select'
  | 'navigate'
  | 'submit'
  | 'search';

export interface AgentResponse {
  speak: string;
  action: AgentAction;
  playwright?: {
    selector?: string;
    value?: string;
    method?: 'fill' | 'click' | 'selectOption' | 'goto';
    url?: string;
  };
  wait_for_user: boolean;
  done: boolean;
  summary?: string;
}

// ── Session ───────────────────────────────────────────────────────────────────

export type AssistantStatus =
  | 'idle'
  | 'starting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'acting'
  | 'done'
  | 'error';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}
