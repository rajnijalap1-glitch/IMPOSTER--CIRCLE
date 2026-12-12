import { Check, Copy, Crown, Link2, LogOut, Play, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { WORD_CATEGORIES } from '../data/wordDecks';
import type { RoomSnapshot } from '../types/imposter';

interface LobbyViewProps {
  room: RoomSnapshot;
  onUpdateSettings: (patch: {
    maxPlayers?: 4 | 5 | 6;
    categoryId?: string;
    showCategoryToImposter?: boolean;
  }) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export function LobbyView({
  room,
  onUpdateSettings,
  onStartGame,
  onLeaveRoom,
}: LobbyViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const me = room.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const emptySeats = Math.max(0, room.settings.maxPlayers - room.players.length);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const copyInviteLink = async () => {
    try {
      const inviteUrl = `${window.location.origin}/?room=${room.roomCode}`;
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      {/* Room Code & Invite Card */}
      <div className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold text-[#b8b0c8]">
              Private Room Code · Share with Friends
            </div>
            <div className="mt-1 flex items-center gap-3">
              <span className="font-mono-code text-3xl sm:text-4xl font-bold tracking-[0.2em] text-[#fcd34d]">
                {room.roomCode}
              </span>
              <button
                type="button"
                onClick={copyCode}
                className="flex h-10 items-center gap-1.5 rounded-lg border border-[#3a3354] bg-[#26213a] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#322b4d]"
              >
                {copiedCode ? <Check className="h-4 w-4 text-[#10b981]" /> : <Copy className="h-4 w-4" />}
                <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copyInviteLink}
              className="flex h-11 items-center gap-2 rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/15 px-4 text-xs font-semibold text-[#fde68a] transition-colors hover:bg-[#f59e0b]/25"
            >
              {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              <span>{copiedLink ? 'Invite Link Copied!' : 'Copy Invite Link'}</span>
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="flex h-11 items-center gap-1.5 rounded-xl border border-[#352f4d] bg-[#13111c] px-3.5 text-xs font-semibold text-[#c5bdd6] transition-colors hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              <span>Leave</span>
            </button>
          </div>
        </div>
      </div>

      {/* Player Seats Grid (Ludo King style up to maxPlayers) */}
      <div className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">
            Players in Circle
          </h2>
          <div className="text-sm font-semibold text-[#fcd34d] tabular-nums">
            {room.players.length} / {room.settings.maxPlayers} Joined
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {room.players.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between rounded-xl border p-3.5 ${
                p.id === room.myPlayerId
                  ? 'border-[#e11d48]/60 bg-[#281e33]'
                  : 'border-[#322c4a] bg-[#151221]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold text-white">
                    {p.name}
                  </span>
                  {p.id === room.myPlayerId && (
                    <span className="text-xs font-medium text-[#fb7185]">(You)</span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-[#9e95b5]">
                  <span>{p.connected ? 'Online' : 'Reconnecting'}</span>
                  {p.score > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{p.score} pts</span>
                    </>
                  )}
                </div>
              </div>
              {p.isHost && (
                <div className="flex items-center gap-1 text-xs font-semibold text-[#fcd34d]">
                  <Crown className="h-4 w-4" />
                  <span>Host</span>
                </div>
              )}
            </div>
          ))}

          {Array.from({ length: emptySeats }).map((_, idx) => (
            <div
              key={`empty-${idx}`}
              className="flex items-center gap-2.5 rounded-xl border border-dashed border-[#342e4d] bg-[#141120] p-3.5 text-xs font-medium text-[#756c8f]"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>Open Friend Seat</span>
            </div>
          ))}
        </div>
      </div>

      {/* Host Settings & Start CTA */}
      <div className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <div className="mb-1.5 text-xs font-semibold text-[#b8b0c8]">
              Room Limit
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([4, 5, 6] as const).map((limit) => (
                <button
                  key={limit}
                  type="button"
                  disabled={!isHost || limit < room.players.length}
                  onClick={() => onUpdateSettings({ maxPlayers: limit })}
                  className={`h-10 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                    room.settings.maxPlayers === limit
                      ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#fcd34d]'
                      : 'border-[#352f4d] bg-[#13111c] text-[#a79ec0] disabled:opacity-40'
                  }`}
                >
                  {limit}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="lobby-category"
              className="mb-1.5 block text-xs font-semibold text-[#b8b0c8]"
            >
              Word Deck
            </label>
            <select
              id="lobby-category"
              disabled={!isHost}
              value={room.settings.categoryId}
              onChange={(e) => onUpdateSettings({ categoryId: e.target.value })}
              className="h-10 w-full rounded-lg border border-[#352f4d] bg-[#13111c] px-3 text-xs font-semibold text-white disabled:opacity-60"
            >
              {WORD_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex h-10 w-full cursor-pointer items-center justify-between rounded-lg border border-[#352f4d] bg-[#13111c] px-3 text-xs font-medium text-[#d6cfe4]">
              <span>Imposter Category Hint</span>
              <input
                type="checkbox"
                disabled={!isHost}
                checked={room.settings.showCategoryToImposter}
                onChange={(e) =>
                  onUpdateSettings({ showCategoryToImposter: e.target.checked })
                }
                className="h-4 w-4 accent-[#e11d48]"
              />
            </label>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[#2d2742] pt-4">
          <p className="text-xs text-[#b8b0c8]">
            {room.players.length < 3
              ? `Invite at least ${3 - room.players.length} more friend${3 - room.players.length === 1 ? '' : 's'} to begin (3 to ${room.settings.maxPlayers} players).`
              : isHost
                ? 'Ready! Server will randomly pick 1 Imposter and deal the secret word.'
                : 'Waiting for the Host to start the game...'}
          </p>

          {isHost && (
            <button
              type="button"
              disabled={room.players.length < 3}
              onClick={onStartGame}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#e11d48] px-6 text-sm font-bold text-white transition-colors hover:bg-[#be123c] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Play className="h-4 w-4" />
              <span>Start Match ({room.players.length} Players)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
