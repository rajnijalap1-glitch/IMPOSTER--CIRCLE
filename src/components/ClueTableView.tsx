import { Eye, EyeOff, Mic, Send, SkipForward } from 'lucide-react';
import { FormEvent, useState } from 'react';
import type { RoomSnapshot } from '../types/imposter';

interface ClueTableViewProps {
  room: RoomSnapshot;
  onSubmitClue: (text: string) => void;
  onSkipTurn: () => void;
}

export function ClueTableView({
  room,
  onSubmitClue,
  onSkipTurn,
}: ClueTableViewProps) {
  const [clueInput, setClueInput] = useState('');
  const [showMySecret, setShowMySecret] = useState(false);

  const me = room.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const isMyTurn = room.turnPlayerId === room.myPlayerId;
  const activePlayer = room.players.find((p) => p.id === room.turnPlayerId);
  const isImposter = room.mySecret.role === 'IMPOSTER';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!clueInput.trim() || !isMyTurn) return;
    onSubmitClue(clueInput.trim());
    setClueInput('');
  };

  const handleSpokenOnCall = () => {
    if (!isMyTurn) return;
    onSubmitClue(`Spoken · R${room.currentRound}`);
    setClueInput('');
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      {/* Top Round & Turn Status Strip */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#2e2842] bg-[#1c192b] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#f59e0b] tabular-nums">
            <span>Round {room.currentRound} of 3</span>
            <span aria-hidden="true">·</span>
            <span>Every friend speaks 3 times</span>
          </div>
          <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-white">
            {isMyTurn
              ? `Your Turn! Give Clue #${room.currentRound}`
              : `${activePlayer?.name ?? 'Friend'} is giving Clue #${room.currentRound}`}
          </h2>
        </div>

        {/* Private Peek Reminder Toggle */}
        <button
          type="button"
          onClick={() => setShowMySecret((prev) => !prev)}
          className={`flex h-11 items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            showMySecret
              ? isImposter
                ? 'border-[#e11d48] bg-[#2e1522] text-[#fda4af]'
                : 'border-[#10b981] bg-[#132922] text-[#a7f3d0]'
              : 'border-[#3a3354] bg-[#13111c] text-[#d6cfe4] hover:border-[#554b7a]'
          }`}
        >
          {showMySecret ? (
            <>
              <EyeOff className="h-4 w-4" />
              <span>
                {isImposter
                  ? `IMPOSTER${room.mySecret.categoryName ? ` (${room.mySecret.categoryName})` : ''}`
                  : `${room.mySecret.secretWord}`}
              </span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" />
              <span>Peek My Word</span>
            </>
          )}
        </button>
      </div>

      {/* 3-Round Clue Board for all Players */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {room.players.map((p) => {
          const speaking = p.id === room.turnPlayerId;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-4 transition-colors ${
                speaking
                  ? 'border-[#f59e0b] bg-[#261f33]'
                  : 'border-[#2e2842] bg-[#1c192b]'
              }`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="truncate text-sm font-bold text-white">
                  {p.name}
                  {p.id === room.myPlayerId && (
                    <span className="ml-1.5 text-xs font-medium text-[#fb7185]">
                      (You)
                    </span>
                  )}
                </div>
                {speaking ? (
                  <span className="text-xs font-bold text-[#fcd34d] whitespace-nowrap">
                    Speaking Now
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#8f86a6] tabular-nums whitespace-nowrap">
                    {p.clues.length} / 3 Clues
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {[0, 1, 2].map((roundIdx) => {
                  const clue = p.clues[roundIdx];
                  const isCurrentSlot =
                    speaking && roundIdx === room.currentRound - 1 && !clue;
                  return (
                    <div
                      key={roundIdx}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                        clue
                          ? 'border-[#3a3354] bg-[#141120] text-[#f7f4ee]'
                          : isCurrentSlot
                            ? 'border-[#f59e0b]/60 bg-[#1a1524] text-[#fcd34d]'
                            : 'border-[#262138] bg-[#151221] text-[#686080]'
                      }`}
                    >
                      <span className="font-mono-code font-semibold text-[#948ab0] tabular-nums">
                        R{roundIdx + 1}
                      </span>
                      <span className="truncate pl-3 font-semibold">
                        {clue ?? (isCurrentSlot ? 'Typing or speaking...' : 'Waiting')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Turn Input Bar */}
      <div className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-4 sm:p-5">
        {isMyTurn ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                maxLength={32}
                value={clueInput}
                onChange={(e) => setClueInput(e.target.value)}
                placeholder={`Type your clue word for Round ${room.currentRound}...`}
                className="h-12 flex-1 rounded-xl border border-[#3a3354] bg-[#13111c] px-4 text-sm text-white placeholder-[#736a8c] focus:border-[#f59e0b] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!clueInput.trim()}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#e11d48] px-5 text-sm font-bold text-white transition-colors hover:bg-[#be123c] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <Send className="h-4 w-4" />
                <span>Send Clue</span>
              </button>
              <button
                type="button"
                onClick={handleSpokenOnCall}
                title="Use this if you already spoke your clue on voice/video call"
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-[#f59e0b]/50 bg-[#f59e0b]/15 px-4 text-xs font-bold text-[#fde68a] transition-colors hover:bg-[#f59e0b]/25 whitespace-nowrap"
              >
                <Mic className="h-4 w-4" />
                <span>Spoken on Call</span>
              </button>
            </div>
            <p className="text-xs text-[#a69dc0]">
              Keep it short (1–2 words). After Round 3 finishes, everyone votes on who the Imposter is!
            </p>
          </form>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#c5bdd6]">
              Waiting for <strong className="text-white">{activePlayer?.name}</strong> to share
              their Round {room.currentRound} clue...
            </p>
            {isHost && (
              <button
                type="button"
                onClick={onSkipTurn}
                className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#3a3354] bg-[#13111c] px-3.5 text-xs font-semibold text-[#c5bdd6] hover:text-white whitespace-nowrap"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>Skip Turn</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
