import { FormEvent, useState } from 'react';
import { Users, Volume2, VolumeX } from 'lucide-react';
import { WORD_CATEGORIES } from '../data/wordDecks';

interface LandingScreenProps {
  initialRoomCode: string;
  connected: boolean;
  errorText: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onCreateRoom: (
    playerName: string,
    maxPlayers: 4 | 5 | 6,
    categoryId: string,
    showCategoryToImposter: boolean,
  ) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
}

export function LandingScreen({
  initialRoomCode,
  connected,
  errorText,
  muted,
  onToggleMute,
  onCreateRoom,
  onJoinRoom,
}: LandingScreenProps) {
  const [mode, setMode] = useState<'create' | 'join'>(
    initialRoomCode ? 'join' : 'create',
  );
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [maxPlayers, setMaxPlayers] = useState<4 | 5 | 6>(6);
  const [categoryId, setCategoryId] = useState('mix');
  const [showCategoryToImposter, setShowCategoryToImposter] = useState(true);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'create') {
      onCreateRoom(playerName, maxPlayers, categoryId, showCategoryToImposter);
    } else {
      onJoinRoom(roomCode, playerName);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#13111c] text-[#f7f4ee] flex flex-col justify-between p-4 sm:p-8">
      {/* Minimal Top Bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5 text-xs font-medium text-[#b8b0c8]">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              connected ? 'bg-[#10b981]' : 'bg-[#f59e0b]'
            }`}
            aria-hidden="true"
          />
          <span>{connected ? 'Live Server Ready' : 'Connecting to Server...'}</span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#2d2740] bg-[#1c192b] text-[#e7e2f0] transition-colors hover:bg-[#27223a]"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </header>

      {/* Main Centered Split Hero */}
      <main className="mx-auto my-6 grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Bespoke SVG Lockup & Simple Rules */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex items-center gap-4">
            <svg
              viewBox="0 0 64 64"
              className="h-14 w-14 shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="10"
                y="12"
                width="32"
                height="42"
                rx="6"
                transform="rotate(-8 10 12)"
                fill="#27223A"
                stroke="#4F456E"
                strokeWidth="2.5"
              />
              <rect
                x="22"
                y="10"
                width="32"
                height="42"
                rx="6"
                transform="rotate(6 22 10)"
                fill="#F7F4EE"
                stroke="#E11D48"
                strokeWidth="2.5"
              />
              <path
                d="M28 29c3.5-4.5 11.5-4.5 15 0-3.5 4.5-11.5 4.5-15 0Z"
                fill="#E11D48"
              />
              <circle cx="35.5" cy="29" r="2.4" fill="#F7F4EE" />
            </svg>
            <div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#fbf8f2] text-balance">
                Imposter Circle
              </h1>
              <p className="mt-1 text-sm font-medium text-[#b8b0c8]">
                Play Guess the Imposter online with 3 to 6 friends anywhere
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#2b253d] bg-[#1a1728] p-5 text-sm text-[#d6cfe4]">
            <div className="flex items-start gap-3">
              <span className="font-mono-code text-xs font-bold text-[#f59e0b] pt-0.5">01</span>
              <p>
                Create a private room (up to 4, 5, or 6 players) and share the
                code or link with friends sitting far away.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="font-mono-code text-xs font-bold text-[#f59e0b] pt-0.5">02</span>
              <p>
                Everyone gets the secret word except one randomly chosen{' '}
                <strong className="text-[#fb7185]">Imposter</strong>.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <span className="font-mono-code text-xs font-bold text-[#f59e0b] pt-0.5">03</span>
              <p>
                Go around for <strong>3 clue rounds</strong> (each person gives
                3 clues), vote together, then the real Imposter unlocks their
                card to reveal themselves!
              </p>
            </div>
          </div>
        </div>

        {/* Right: Create or Join Card */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-6 shadow-2xl"
          >
            {/* Segmented Mode Switch */}
            <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#13111c] p-1">
              <button
                type="button"
                onClick={() => setMode('create')}
                className={`h-11 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'create'
                    ? 'bg-[#e11d48] text-white'
                    : 'text-[#b8b0c8] hover:text-white'
                }`}
              >
                Create Room
              </button>
              <button
                type="button"
                onClick={() => setMode('join')}
                className={`h-11 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'join'
                    ? 'bg-[#e11d48] text-white'
                    : 'text-[#b8b0c8] hover:text-white'
                }`}
              >
                Join Room
              </button>
            </div>

            {errorText && (
              <div className="mb-4 rounded-xl border border-[#e11d48]/40 bg-[#e11d48]/15 px-3.5 py-2.5 text-xs font-medium text-[#fecdd3]">
                {errorText}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="player-name"
                  className="mb-1.5 block text-xs font-semibold text-[#c5bdd6]"
                >
                  Your Name
                </label>
                <input
                  id="player-name"
                  type="text"
                  required
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="e.g. Aarav, Priya, Kabir"
                  className="h-12 w-full rounded-xl border border-[#352f4d] bg-[#13111c] px-4 text-sm text-white placeholder-[#6f6787] focus:border-[#e11d48] focus:outline-none"
                />
              </div>

              {mode === 'join' ? (
                <div>
                  <label
                    htmlFor="room-code"
                    className="mb-1.5 block text-xs font-semibold text-[#c5bdd6]"
                  >
                    Room Code
                  </label>
                  <input
                    id="room-code"
                    type="text"
                    required
                    maxLength={8}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    placeholder="6-LETTER CODE (e.g. K7M9QP)"
                    className="font-mono-code h-12 w-full rounded-xl border border-[#352f4d] bg-[#13111c] px-4 text-base font-bold tracking-widest text-white uppercase placeholder-[#6f6787] focus:border-[#e11d48] focus:outline-none"
                  />
                </div>
              ) : (
                <>
                  {/* Max Players Limit (4, 5, or 6 like Ludo King) */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#c5bdd6]">
                      <span>Player Limit (Max Friends)</span>
                      <span className="flex items-center gap-1 text-[#f59e0b] tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        Up to {maxPlayers} Players
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {([4, 5, 6] as const).map((limit) => (
                        <button
                          key={limit}
                          type="button"
                          onClick={() => setMaxPlayers(limit)}
                          className={`h-11 rounded-xl border text-sm font-semibold transition-colors tabular-nums ${
                            maxPlayers === limit
                              ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#fcd34d]'
                              : 'border-[#352f4d] bg-[#13111c] text-[#b8b0c8] hover:border-[#4e456e]'
                          }`}
                        >
                          {limit} Players
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Word Category */}
                  <div>
                    <label
                      htmlFor="word-category"
                      className="mb-1.5 block text-xs font-semibold text-[#c5bdd6]"
                    >
                      Word Deck Category
                    </label>
                    <select
                      id="word-category"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="h-12 w-full rounded-xl border border-[#352f4d] bg-[#13111c] px-3.5 text-sm text-white focus:border-[#e11d48] focus:outline-none"
                    >
                      {WORD_CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#2e2842] bg-[#161324] px-4 py-3">
                    <span className="text-xs font-medium text-[#d6cfe4]">
                      Give Imposter the Category Hint
                    </span>
                    <input
                      type="checkbox"
                      checked={showCategoryToImposter}
                      onChange={(e) => setShowCategoryToImposter(e.target.checked)}
                      className="h-4 w-4 accent-[#e11d48]"
                    />
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={!connected}
                className="h-12 w-full rounded-xl bg-[#e11d48] px-5 text-sm font-bold text-white transition-colors hover:bg-[#be123c] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mode === 'create' ? 'Create Online Room' : 'Join Room'}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* Single Flat Control Hint Line */}
      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-[#8f86a6]">
        3 to 6 Friends Online · Server Picks Imposter Fairly · 3 Clue Rounds · Vote &amp; Self-Unlock Reveal
      </footer>
    </div>
  );
}
