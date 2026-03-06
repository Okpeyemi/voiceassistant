'use client';

import { useRef, useEffect } from 'react';
import { type ChatMessage } from '@/types';

interface Props {
  messages: ChatMessage[];
}

export default function ChatPanel({ messages }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col gap-2 p-3 overflow-y-auto flex-1">
      {messages.length === 0 && (
        <p className="text-zinc-500 text-sm text-center mt-8">
          La conversation apparaîtra ici.
        </p>
      )}
      {messages.map((msg, i) => (
        <div
          key={i}
          className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
            msg.role === 'user'
              ? 'self-end bg-blue-600 text-white rounded-br-sm'
              : 'self-start bg-zinc-800 text-zinc-100 rounded-bl-sm'
          }`}
        >
          {msg.text}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
