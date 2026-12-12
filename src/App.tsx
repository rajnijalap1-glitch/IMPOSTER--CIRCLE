import { useMemo, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { partySound } from './audio/soundEngine';
import { ClueTableView } from './components/ClueTableView';
import { LandingScreen } from './components/LandingScreen';
import { LobbyView } from './components/LobbyView';
import { SecretCardView } from './components/SecretCardView';
import { VotingAndRevealView } from './components/VotingAndRevealView';
import { useImposterSocket } from './hooks/useImposterSocket';

export default function App() {
  const { connected, roomState, errorText, sendMessage } = useImposterSocket();
  const [muted, setMuted] = useState(false);

  const initialRoomCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }, []);

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      partySound.setMuted(next);
      return next;
    });
  };

  if (!roomState) {
    return (
      <LandingScreen
        initialRoomCode={initialRoomCode}
        connected={connected}
        errorText={errorText}
        muted={muted}
        onToggleMute={handleToggleMute}
        onCreateRoom={(playerName, maxPlayers, categoryId, showCategoryToImposter) =>
          sendMessage({
            type: 'room:create',
            playerName,
            maxPlayers,
            categoryId,
            showCategoryToImposter,
          })
        }
        onJoinRoom={(roomCode, playerName) =>
          sendMessage({
            type: 'room:join',
            roomCode,
            playerName,
          })
        }
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#13111c] text-[#f7f4ee] flex flex-col">
      {/* Clean Single-Row Top Bar */}
      <header className="border-b border-[#262138] bg-[#171422] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              Imposter Circle
            </span>
            <span className="hidden sm:inline text-xs text-[#6f6787]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-code hidden sm:inline text-xs font-bold text-[#fcd34d] tabular-nums whitespace-nowrap">
              Room {roomState.roomCode}
            </span>
            <span className="hidden md:inline text-xs text-[#6f6787]" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline text-xs font-medium text-[#b8b0c8] tabular-nums whitespace-nowrap">
              {roomState.players.length} / {roomState.settings.maxPlayers} Players
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-medium text-[#b8b0c8] hidden sm:inline whitespace-nowrap">
              {connected ? 'Live Sync' : 'Reconnecting...'}
            </span>
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2f2945] bg-[#1e1a2e] text-[#e7e2f0] hover:bg-[#2a2440]"
            >
              {muted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Active Play Table */}
      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {errorText && (
          <div className="mx-auto mb-4 max-w-4xl rounded-xl border border-[#e11d48]/50 bg-[#e11d48]/15 px-4 py-2.5 text-xs font-semibold text-[#fecdd3]">
            {errorText}
          </div>
        )}

        {roomState.phase === 'LOBBY' && (
          <LobbyView
            room={roomState}
            onUpdateSettings={(patch) =>
              sendMessage({ type: 'room:update_settings', ...patch })
            }
            onStartGame={() => sendMessage({ type: 'game:start' })}
            onLeaveRoom={() => sendMessage({ type: 'room:leave' })}
          />
        )}

        {roomState.phase === 'ROLE_REVEAL' && (
          <SecretCardView
            room={roomState}
            onAckRole={() => sendMessage({ type: 'game:ack_role' })}
            onForceStartClues={() => sendMessage({ type: 'game:force_start_clues' })}
          />
        )}

        {roomState.phase === 'CLUE_ROUNDS' && (
          <ClueTableView
            room={roomState}
            onSubmitClue={(text) => sendMessage({ type: 'game:submit_clue', text })}
            onSkipTurn={() => sendMessage({ type: 'game:skip_turn' })}
          />
        )}

        {(roomState.phase === 'VOTING' ||
          roomState.phase === 'IMPOSTER_UNLOCK' ||
          roomState.phase === 'ROUND_RESULT') && (
          <VotingAndRevealView
            room={roomState}
            onCastVote={(targetId) => sendMessage({ type: 'game:cast_vote', targetId })}
            onUnlockImposter={() => sendMessage({ type: 'game:unlock_imposter' })}
            onNextRound={() => sendMessage({ type: 'game:next_round' })}
            onLeaveRoom={() => sendMessage({ type: 'room:leave' })}
          />
        )}
      </main>
    </div>
  );
}
