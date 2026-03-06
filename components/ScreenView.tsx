'use client';

interface Props {
  frame: string | null; // base64 JPEG
}

/**
 * Affiche le flux de captures du navigateur Playwright (JPEG @ ~8fps via WebSocket).
 */
export default function ScreenView({ frame }: Props) {
  if (!frame) {
    return (
      <div className="flex items-center justify-center w-full h-full bg-zinc-900">
        <div className="flex flex-col items-center gap-3 text-zinc-500">
          <div className="w-8 h-8 border-2 border-zinc-600 border-t-zinc-400 rounded-full animate-spin" />
          <p className="text-sm">En attente du navigateur…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-black overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`data:image/jpeg;base64,${frame}`}
        alt="Navigateur"
        className="w-full h-full object-contain"
        draggable={false}
      />
    </div>
  );
}
