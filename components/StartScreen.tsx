'use client';

interface Props {
  onStart: () => void;
  isConnected: boolean;
  isStarting: boolean;
}

export default function StartScreen({ onStart, isConnected, isStarting }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 p-8 bg-zinc-950 text-white">
      <div className="text-5xl">🎙</div>
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Voice Form Assistant</h1>
        <p className="mt-2 text-zinc-400 text-sm max-w-xs leading-relaxed">
          Dites-moi ce que vous voulez faire — l&apos;assistant ouvrira le bon site
          et remplira le formulaire pour vous.
        </p>
      </div>

      <button
        onClick={onStart}
        disabled={!isConnected || isStarting}
        className={`
          px-6 py-3 rounded-full font-semibold text-sm transition-all
          ${!isConnected
            ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
            : isStarting
            ? 'bg-blue-700 text-white cursor-wait animate-pulse'
            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30'
          }
        `}
      >
        {!isConnected
          ? 'Connexion…'
          : isStarting
          ? 'Démarrage du navigateur…'
          : 'Démarrer'}
      </button>

      {!isConnected && (
        <p className="text-xs text-zinc-600">
          Connexion au serveur en cours…
        </p>
      )}
    </div>
  );
}
