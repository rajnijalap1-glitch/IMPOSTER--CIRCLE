export type GamePhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'CLUE_ROUNDS'
  | 'VOTING'
  | 'IMPOSTER_UNLOCK'
  | 'ROUND_RESULT';

export type PlayerRole = 'CREWMATE' | 'IMPOSTER';

export interface RoomSettings {
  maxPlayers: 4 | 5 | 6;
  categoryId: string;
  showCategoryToImposter: boolean;
}

export interface PlayerPublicView {
  id: string;
  name: string;
  seatIndex: number;
  connected: boolean;
  isHost: boolean;
  readyForClues: boolean;
  clues: string[];
  hasVoted: boolean;
  votedForId: string | null;
  score: number;
}

export interface MySecretView {
  role: PlayerRole | null;
  secretWord: string | null;
  categoryName: string | null;
}

export interface RevealSummary {
  imposterId: string | null;
  imposterName: string | null;
  secretWord: string | null;
  categoryName: string | null;
  caughtByGroup: boolean | null;
  topSuspectIds: string[];
  voteCounts: Record<string, number>;
  unlocked: boolean;
}

export interface RoomSnapshot {
  roomCode: string;
  matchNumber: number;
  phase: GamePhase;
  settings: RoomSettings;
  myPlayerId: string;
  players: PlayerPublicView[];
  currentRound: 1 | 2 | 3;
  turnPlayerId: string | null;
  mySecret: MySecretView;
  canUnlockImposter: boolean;
  revealSummary: RevealSummary | null;
  statusBanner: string;
}

export type ClientMessage =
  | {
      type: 'room:create';
      playerName: string;
      maxPlayers: 4 | 5 | 6;
      categoryId: string;
      showCategoryToImposter: boolean;
    }
  | {
      type: 'room:join';
      roomCode: string;
      playerName: string;
      playerId?: string;
    }
  | {
      type: 'room:reconnect';
      roomCode: string;
      playerId: string;
    }
  | {
      type: 'room:update_settings';
      maxPlayers?: 4 | 5 | 6;
      categoryId?: string;
      showCategoryToImposter?: boolean;
    }
  | { type: 'game:start' }
  | { type: 'game:ack_role' }
  | { type: 'game:force_start_clues' }
  | { type: 'game:submit_clue'; text: string }
  | { type: 'game:skip_turn' }
  | { type: 'game:cast_vote'; targetId: string }
  | { type: 'game:unlock_imposter' }
  | { type: 'game:next_round' }
  | { type: 'room:leave' };

export type ServerMessage =
  | { type: 'room:state'; state: RoomSnapshot }
  | { type: 'room:error'; message: string }
  | { type: 'room:left' };
