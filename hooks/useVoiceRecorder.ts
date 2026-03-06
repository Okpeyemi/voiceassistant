'use client';

import { useCallback, useRef, useState } from 'react';

interface UseVoiceRecorderReturn {
  isRecording: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
}

/**
 * Enregistre le micro via MediaRecorder et renvoie des chunks WebM base64
 * au callback `onChunk` toutes les `chunkInterval` ms.
 */
export function useVoiceRecorder(
  onChunk: (base64: string) => void,
  chunkInterval = 250
): UseVoiceRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startRecording = useCallback(async () => {
    if (isRecording) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = async (e) => {
        if (e.data.size === 0) return;
        const arrayBuffer = await e.data.arrayBuffer();
        const base64 = btoa(
          String.fromCharCode(...new Uint8Array(arrayBuffer))
        );
        onChunk(base64);
      };

      recorder.start(chunkInterval);
      setIsRecording(true);
    } catch (err) {
      console.error('[useVoiceRecorder] Accès micro refusé:', err);
    }
  }, [isRecording, onChunk, chunkInterval]);

  const stopRecording = useCallback(() => {
    if (!isRecording) return;

    mediaRecorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    mediaRecorderRef.current = null;
    streamRef.current = null;
    setIsRecording(false);
  }, [isRecording]);

  return { isRecording, startRecording, stopRecording };
}
