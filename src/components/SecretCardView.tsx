import { Check, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { partySound } from '../audio/soundEngine';
import type { RoomSnapshot } from '../types/imposter';

interface SecretCardViewProps {
  room: RoomSnapshot;
  onAckRole: () => void;
  onForceStartClues: () => void;
}

export function SecretCardView({
  room,
  onAckRole,
  onForceStartClues,
}: SecretCardViewProps) {
  const [peeking, setPeeking] = useState(false);

  const me = room.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const isImposter = room.mySecret.role === 'IMPOSTER';
  const readyCount = room.players.filter((p) => p.readyForClues).length;

  const togglePeek = () => {
    partySound.playCardFlip();
    setPeeking((prev) => !prev);
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="text-center">
        <div className="text-xs font-semibold text-[#f59e0b] tabular-nums">
          Match #{room.matchNumber} · Secret Deal
        </div>
        <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
          Peek Your Secret Card
        </h2>
        <p className="mt-1 text-sm text-[#b8b0c8]">
          Make sure nobody else can see your screen before revealing your word.
        </p>
      </div>

      {/* Interactive Tap-to-Peek Card */}
      <button
        type="button"
        onClick={togglePeek}
        className={`w-full min-h-[250px] rounded-2xl border-2 p-6 text-center transition-transform active:scale-[0.99] flex flex-col items-center justify-center ${
          !peeking
            ? 'border-[#3d3559] bg-[#1e1a2e] hover:border-[#574c7d]'
            : isImposter
              ? 'border-[#e11d48] bg-[#2c1522]'
              : 'border-[#10b981] bg-[#132922]'
        }`}
      >
        {!peeking ? (
          <>
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2a2440] text-[#fcd34d]">
              <Eye className="h-7 w-7" />
            </div>
            <div className="font-display text-xl font-bold text-white">
              Tap to Reveal Your Word
            </div>
            <p className="mt-1.5 text-xs text-[#a69dc0]">
              Tap again anytime to hide it back
            </p>
          </>
        ) : isImposter ? (
          <>
            <div className="mb-2 text-xs font-bold tracking-wider text-[#fda4af] uppercase">
              Secret Role
            </div>
            <div className="font-display text-3xl sm:text-4xl font-bold text-[#fb7185]">
              YOU ARE THE IMPOSTER
            </div>
            <p className="mt-3 max-w-md text-sm text-[#ffe4e6]">
              You do not know the secret word. Listen carefully to your friends&apos;
              clues across 3 rounds and blend in!
            </p>
            <div className="mt-4 rounded-xl bg-[#1a0d14]/70 px-4 py-2 text-xs font-semibold text-[#fecdd3]">
              {room.mySecret.categoryName
                ? `Category Hint: ${room.mySecret.categoryName}`
                : 'No Category Hint — Pure Bluffing!'}
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-[#fda4af]">
              <EyeOff className="h-3.5 w-3.5" />
              <span>Tap card to hide</span>
            </div>
          </>
        ) : (
          <>
            <div className="mb-2 text-xs font-bold tracking-wider text-[#6ee7b7] uppercase">
              {room.mySecret.categoryName ?? 'Secret Word'}
            </div>
            <div className="font-display text-4xl sm:text-5xl font-bold text-[#f7f4ee]">
              {room.mySecret.secretWord}
            </div>
            <p className="mt-3 max-w-md text-sm text-[#d1fae5]">
              Give 1 clever clue per round (3 rounds total) that proves you know
              the word without giving it away to the Imposter.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-[#6ee7b7]">
              <EyeOff className="h-3.5 w-3.5" />
              <span>Tap card to hide</span>
            </div>
          </>
        )}
      </button>

      {/* Ready Action & Player Status */}
      <div className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-bold text-white tabular-nums">
              Players Ready: {readyCount} / {room.players.length}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
              {room.players.map((p) => (
                <span
                  key={p.id}
                  className={`inline-flex items-center gap-1 font-medium ${
                    p.readyForClues ? 'text-[#34d399]' : 'text-[#8f86a6]'
                  }`}
                >
                  {p.readyForClues && <Check className="h-3.5 w-3.5" />}
                  {p.name}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!me?.readyForClues ? (
              <button
                type="button"
                onClick={onAckRole}
                className="h-12 rounded-xl bg-[#e11d48] px-6 text-sm font-bold text-white transition-colors hover:bg-[#be123c] whitespace-nowrap"
              >
                Got My Card · Ready
              </button>
            ) : (
              <div className="flex h-12 items-center rounded-xl border border-[#10b981]/40 bg-[#10b981]/15 px-4 text-xs font-bold text-[#6ee7b7] whitespace-nowrap">
                Waiting for Friends...
              </div>
            )}

            {isHost && readyCount < room.players.length && (
              <button
                type="button"
                onClick={onForceStartClues}
                className="h-12 rounded-xl border border-[#3a3354] bg-[#26213a] px-4 text-xs font-semibold text-[#e7e2f0] transition-colors hover:bg-[#322b4d] whitespace-nowrap"
              >
                Start Round 1 Now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
