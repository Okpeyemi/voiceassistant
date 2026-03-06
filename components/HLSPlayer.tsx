'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  streamUrl: string | null;
}

export default function HLSPlayer({ streamUrl }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!streamUrl || !videoRef.current) return;

    setIsLoading(true);
    setError(null);

    const video = videoRef.current;
    let destroyed = false;

    // Dès que le navigateur a assez de données pour afficher une image
    const onCanPlay = () => {
      setIsLoading(false);
      video
        .play()
        .then(() => console.log('[HLSPlayer] Lecture démarrée'))
        .catch((e) => console.warn('[HLSPlayer] play() refusé:', e));
    };
    video.addEventListener('canplay', onCanPlay, { once: true });

    async function init() {
      const { default: Hls } = await import('hls.js');
      if (destroyed) return;

      if (Hls.isSupported()) {
        const hls = new Hls({
          liveSyncDurationCount: 2,
          liveMaxLatencyDurationCount: 6,
          enableWorker: true,
          manifestLoadingMaxRetry: 20,
          manifestLoadingRetryDelay: 500,
          manifestLoadingMaxRetryTimeout: 30_000,
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          console.warn('[HLSPlayer] HLS error:', data.type, data.details, data.fatal);
          if (data.fatal) {
            setIsLoading(false);
            setError(`Erreur stream : ${data.details}`);
          }
        });

        hls.loadSource(streamUrl!);
        hls.attachMedia(video);

        // Nettoyage
        const cleanup = () => {
          hls.destroy();
        };
        video.addEventListener('hlsDestroy', cleanup, { once: true });

        return () => {
          hls.destroy();
        };
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // Safari natif HLS
        video.src = streamUrl!;
      } else {
        setError('HLS non supporté dans ce navigateur');
      }
    }

    const cleanupPromise = init();

    return () => {
      destroyed = true;
      video.removeEventListener('canplay', onCanPlay);
      cleanupPromise.then((fn) => fn?.());
    };
  }, [streamUrl]);

  if (!streamUrl) {
    return (
      <div className="flex items-center justify-center w-full h-full bg-zinc-900 text-zinc-500 text-sm">
        En attente du stream…
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-black">
      {/* autoPlay + muted = autoplay autorisé par tous les navigateurs modernes */}
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        autoPlay
        muted
        playsInline
        controls
      />
      {/* Spinner pendant le chargement */}
      {isLoading && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 pointer-events-none">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-zinc-300 text-sm">Connexion au stream…</p>
          <p className="text-zinc-500 text-xs">Première image dans ~3 secondes</p>
        </div>
      )}
      {/* Overlay erreur fatale */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/90">
          <p className="text-red-400 text-sm">⚠️ {error}</p>
          <p className="text-zinc-500 text-xs">Voir la console du serveur</p>
        </div>
      )}
    </div>
  );
}

