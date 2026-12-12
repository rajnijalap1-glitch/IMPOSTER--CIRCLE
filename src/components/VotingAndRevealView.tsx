import { Check, LockOpen, RotateCcw, ShieldAlert, Trophy, Vote } from 'lucide-react';
import { partySound } from '../audio/soundEngine';
import type { RoomSnapshot } from '../types/imposter';

interface VotingAndRevealViewProps {
  room: RoomSnapshot;
  onCastVote: (targetId: string) => void;
  onUnlockImposter: () => void;
  onNextRound: () => void;
  onLeaveRoom: () => void;
}

export function VotingAndRevealView({
  room,
  onCastVote,
  onUnlockImposter,
  onNextRound,
  onLeaveRoom,
}: VotingAndRevealViewProps) {
  const me = room.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const votedCount = room.players.filter((p) => p.hasVoted).length;
  const reveal = room.revealSummary;

  const handleVote = (targetId: string) => {
    partySound.playVoteCast();
    onCastVote(targetId);
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      {/* VOTING PHASE */}
      {room.phase === 'VOTING' && (
        <>
          <div className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-5 text-center">
            <div className="text-xs font-semibold text-[#f59e0b] tabular-nums">
              3 Clue Rounds Complete · {votedCount} / {room.players.length} Voted
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              Who Is the Imposter?
            </h2>
            <p className="mt-1 text-sm text-[#b8b0c8]">
              Review everyone&apos;s 3 clues below and tap the friend you suspect most.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {room.players.map((p) => {
              const selected = me?.votedForId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleVote(p.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors min-h-[140px] ${
                    selected
                      ? 'border-[#e11d48] bg-[#2d1724]'
                      : 'border-[#2e2842] bg-[#1c192b] hover:border-[#554b7a]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-white">
                        {p.name}
                        {p.id === room.myPlayerId && (
                          <span className="ml-1.5 text-xs font-medium text-[#948ab0]">
                            (You)
                          </span>
                        )}
                      </span>
                      {selected ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#fb7185]">
                          <Check className="h-4 w-4" />
                          Your Vote
                        </span>
                      ) : (
                        <Vote className="h-4 w-4 text-[#736a8c]" />
                      )}
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-[#d6cfe4]">
                      {p.clues.map((c, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="font-mono-code text-[#8f86a6]">R{idx + 1}:</span>
                          <span className="font-medium">{c}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 border-t border-[#2d2742] pt-2 text-xs text-[#9e95b5]">
                    {p.hasVoted ? 'Has voted' : 'Still choosing...'}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* IMPOSTER SELF-UNLOCK PHASE */}
      {room.phase === 'IMPOSTER_UNLOCK' && reveal && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-5 sm:p-6">
            <div className="text-xs font-semibold text-[#f59e0b]">
              Group Votes Are In
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Vote Tally
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {room.players.map((p) => {
                const count = reveal.voteCounts[p.id] ?? 0;
                const isTop = reveal.topSuspectIds.includes(p.id);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                      isTop
                        ? 'border-[#f59e0b]/60 bg-[#2a2130]'
                        : 'border-[#2e2842] bg-[#151221]'
                    }`}
                  >
                    <div>
                      <span className="text-sm font-bold text-white">{p.name}</span>
                      {isTop && (
                        <span className="ml-2 text-xs font-semibold text-[#fcd34d]">
                          Most Suspected
                        </span>
                      )}
                    </div>
                    <span className="font-mono-code text-sm font-bold text-[#f7f4ee] tabular-nums">
                      {count} {count === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {room.canUnlockImposter ? (
            <div className="rounded-2xl border-2 border-[#e11d48] bg-[#2a1420] p-6 sm:p-8 text-center shadow-2xl">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e11d48]/20 text-[#fb7185]">
                <ShieldAlert className="h-8 w-8" />
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Time to Reveal Yourself!
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#ffe4e6]">
                Everyone has voted. Unlock your secret card now to announce to your
                friends: &ldquo;Main Imposter Hoon!&rdquo;
              </p>
              <button
                type="button"
                onClick={onUnlockImposter}
                className="mt-6 inline-flex h-14 items-center gap-2.5 rounded-xl bg-[#e11d48] px-8 text-base font-bold text-white shadow-lg transition-colors hover:bg-[#be123c]"
              >
                <LockOpen className="h-5 w-5" />
                <span>Unlock Card · Main Imposter Hoon!</span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#352f4d] bg-[#1c192b] p-7 text-center">
              <div className="font-display text-xl sm:text-2xl font-bold text-[#fcd34d]">
                Waiting for the Imposter to Unlock Their Card...
              </div>
              <p className="mt-2 text-sm text-[#b8b0c8]">
                Only the real Imposter sees the Unlock button right now! Watch who
                steps up and declares &ldquo;Main Imposter Hoon!&rdquo;
              </p>
            </div>
          )}
        </div>
      )}

      {/* ROUND RESULT PHASE */}
      {room.phase === 'ROUND_RESULT' && reveal && (
        <div className="space-y-6">
          <div
            className={`rounded-2xl border-2 p-6 sm:p-8 text-center ${
              reveal.caughtByGroup
                ? 'border-[#10b981] bg-[#132922]'
                : 'border-[#e11d48] bg-[#2b1420]'
            }`}
          >
            <div className="text-xs font-bold tracking-wider uppercase text-[#fcd34d]">
              Imposter Revealed
            </div>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">
              {reveal.imposterName}: &ldquo;Main Imposter Hoon!&rdquo;
            </h2>
            <p className="mt-2 text-base font-semibold text-[#f7f4ee]">
              {reveal.caughtByGroup
                ? 'The friends caught the Imposter!'
                : 'The Imposter fooled the group and escaped!'}
            </p>
            <div className="mt-4 inline-flex items-center gap-3 rounded-xl bg-[#13111c]/80 px-5 py-2.5 text-sm">
              <span className="text-[#b8b0c8]">Secret Word:</span>
              <span className="font-display text-lg font-bold text-[#fcd34d]">
                {reveal.secretWord}
              </span>
              {reveal.categoryName && (
                <span className="text-xs text-[#948ab0]">({reveal.categoryName})</span>
              )}
            </div>
          </div>

          {/* Scoreboard */}
          <div className="rounded-2xl border border-[#2e2842] bg-[#1c192b] p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#f59e0b]" />
                <h3 className="font-display text-xl font-bold text-white">
                  Circle Scoreboard
                </h3>
              </div>
              <span className="text-xs text-[#9e95b5] tabular-nums">
                Match #{room.matchNumber}
              </span>
            </div>

            <div className="space-y-2">
              {[...room.players]
                .sort((a, b) => b.score - a.score)
                .map((p) => {
                  const wasImposter = p.id === reveal.imposterId;
                  const votesGot = reveal.voteCounts[p.id] ?? 0;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-[#2f2945] bg-[#151221] px-4 py-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="truncate text-sm font-bold text-white">
                          {p.name}
                        </span>
                        {wasImposter && (
                          <span className="text-xs font-bold text-[#fb7185]">
                            Imposter
                          </span>
                        )}
                        <span className="text-xs text-[#8f86a6] tabular-nums">
                          · {votesGot} {votesGot === 1 ? 'vote' : 'votes'}
                        </span>
                      </div>
                      <span className="font-mono-code text-sm font-bold text-[#fcd34d] tabular-nums">
                        {p.score} pts
                      </span>
                    </div>
                  );
                })}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[#2d2742] pt-4">
              <button
                type="button"
                onClick={onLeaveRoom}
                className="h-11 rounded-xl border border-[#3a3354] bg-[#13111c] px-4 text-xs font-semibold text-[#c5bdd6] hover:text-white"
              >
                Leave Room
              </button>

              {isHost ? (
                <button
                  type="button"
                  onClick={onNextRound}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#e11d48] px-6 text-sm font-bold text-white transition-colors hover:bg-[#be123c]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Next Round (New Imposter)</span>
                </button>
              ) : (
                <div className="text-xs font-medium text-[#b8b0c8]">
                  Waiting for Host to deal the next round...
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
