import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import { pickRandomWord } from './src/data/wordDecks.ts';
import type {
  ClientMessage,
  GamePhase,
  PlayerPublicView,
  RevealSummary,
  RoomSettings,
  RoomSnapshot,
  ServerMessage,
} from './src/types/imposter.ts';

interface ServerPlayer {
  id: string;
  name: string;
  seatIndex: number;
  connected: boolean;
  isHost: boolean;
  readyForClues: boolean;
  clues: string[];
  votedForId: string | null;
  score: number;
  ws: WebSocket | null;
}

interface ServerRoom {
  roomCode: string;
  matchNumber: number;
  phase: GamePhase;
  settings: RoomSettings;
  players: ServerPlayer[];
  imposterId: string | null;
  secretWord: string | null;
  categoryName: string | null;
  usedWords: Set<string>;
  currentRound: 1 | 2 | 3;
  turnOrder: string[];
  turnCursor: number;
  imposterUnlocked: boolean;
  statusBanner: string;
  lastActivityAt: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rooms = new Map<string, ServerRoom>();
const socketSession = new WeakMap<WebSocket, { roomCode: string; playerId: string }>();

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `RM${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function sendMsg(ws: WebSocket | null, payload: ServerMessage) {
  if (!ws || ws.readyState !== 1) return;
  ws.send(JSON.stringify(payload));
}

function sendError(ws: WebSocket, message: string) {
  sendMsg(ws, { type: 'room:error', message });
}

function sanitizeName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 18);
}

function computeVoteTally(room: ServerRoom): {
  voteCounts: Record<string, number>;
  topSuspectIds: string[];
  caughtByGroup: boolean;
} {
  const voteCounts: Record<string, number> = {};
  for (const p of room.players) {
    voteCounts[p.id] = 0;
  }
  for (const p of room.players) {
    if (p.votedForId && voteCounts[p.votedForId] !== undefined) {
      voteCounts[p.votedForId] += 1;
    }
  }
  let maxVotes = 0;
  for (const count of Object.values(voteCounts)) {
    if (count > maxVotes) maxVotes = count;
  }
  const topSuspectIds =
    maxVotes > 0
      ? Object.entries(voteCounts)
          .filter(([, count]) => count === maxVotes)
          .map(([id]) => id)
      : [];

  const caughtByGroup =
    Boolean(room.imposterId) &&
    topSuspectIds.length === 1 &&
    topSuspectIds[0] === room.imposterId;

  return { voteCounts, topSuspectIds, caughtByGroup };
}

function buildSnapshotForPlayer(room: ServerRoom, player: ServerPlayer): RoomSnapshot {
  const isImposter = room.imposterId === player.id;
  const inMatch = room.phase !== 'LOBBY';

  let mySecret: RoomSnapshot['mySecret'] = {
    role: null,
    secretWord: null,
    categoryName: null,
  };

  if (inMatch && room.imposterId) {
    mySecret = {
      role: isImposter ? 'IMPOSTER' : 'CREWMATE',
      secretWord: isImposter ? null : room.secretWord,
      categoryName:
        !isImposter || room.settings.showCategoryToImposter ? room.categoryName : null,
    };
  }

  const showVotes = room.phase === 'IMPOSTER_UNLOCK' || room.phase === 'ROUND_RESULT';
  let revealSummary: RevealSummary | null = null;

  if (showVotes) {
    const { voteCounts, topSuspectIds, caughtByGroup } = computeVoteTally(room);
    if (room.phase === 'IMPOSTER_UNLOCK') {
      revealSummary = {
        imposterId: null,
        imposterName: null,
        secretWord: null,
        categoryName: room.categoryName,
        caughtByGroup: null,
        topSuspectIds,
        voteCounts,
        unlocked: false,
      };
    } else {
      const imposterPlayer = room.players.find((p) => p.id === room.imposterId);
      revealSummary = {
        imposterId: room.imposterId,
        imposterName: imposterPlayer ? imposterPlayer.name : 'Unknown',
        secretWord: room.secretWord,
        categoryName: room.categoryName,
        caughtByGroup,
        topSuspectIds,
        voteCounts,
        unlocked: true,
      };
    }
  }

  const publicPlayers: PlayerPublicView[] = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    seatIndex: p.seatIndex,
    connected: p.connected,
    isHost: p.isHost,
    readyForClues: p.readyForClues,
    clues: [...p.clues],
    hasVoted: p.votedForId !== null,
    votedForId: showVotes || p.id === player.id ? p.votedForId : null,
    score: p.score,
  }));

  const turnPlayerId =
    room.phase === 'CLUE_ROUNDS' && room.turnCursor < room.turnOrder.length
      ? room.turnOrder[room.turnCursor]
      : null;

  return {
    roomCode: room.roomCode,
    matchNumber: room.matchNumber,
    phase: room.phase,
    settings: { ...room.settings },
    myPlayerId: player.id,
    players: publicPlayers,
    currentRound: room.currentRound,
    turnPlayerId,
    mySecret,
    canUnlockImposter:
      room.phase === 'IMPOSTER_UNLOCK' && isImposter && !room.imposterUnlocked,
    revealSummary,
    statusBanner: room.statusBanner,
  };
}

function broadcastRoom(room: ServerRoom) {
  room.lastActivityAt = Date.now();
  for (const player of room.players) {
    if (player.connected && player.ws) {
      sendMsg(player.ws, {
        type: 'room:state',
        state: buildSnapshotForPlayer(room, player),
      });
    }
  }
}

function ensureHost(room: ServerRoom) {
  if (room.players.some((p) => p.isHost && p.connected)) return;
  for (const p of room.players) p.isHost = false;
  const candidate = room.players.find((p) => p.connected) ?? room.players[0];
  if (candidate) {
    candidate.isHost = true;
  }
}

function startNewMatch(room: ServerRoom) {
  if (room.players.length < 3) return;
  room.matchNumber += 1;
  const { word, categoryName } = pickRandomWord(room.settings.categoryId, room.usedWords);
  const imposterIdx = crypto.randomInt(room.players.length);
  const chosenImposter = room.players[imposterIdx];

  room.imposterId = chosenImposter.id;
  room.secretWord = word;
  room.categoryName = categoryName;
  room.currentRound = 1;
  room.turnOrder = room.players.map((p) => p.id);
  room.turnCursor = 0;
  room.imposterUnlocked = false;
  room.phase = 'ROLE_REVEAL';
  room.statusBanner = 'Secret cards dealt! Tap to peek your word privately, then press Ready.';

  for (const p of room.players) {
    p.readyForClues = false;
    p.clues = [];
    p.votedForId = null;
  }
}

function advanceTurn(room: ServerRoom) {
  room.turnCursor += 1;
  if (room.turnCursor >= room.turnOrder.length) {
    if (room.currentRound < 3) {
      room.currentRound = (room.currentRound + 1) as 1 | 2 | 3;
      room.turnCursor = 0;
      const firstPlayer = room.players.find((p) => p.id === room.turnOrder[0]);
      room.statusBanner = `Round ${room.currentRound} of 3! ${firstPlayer?.name ?? 'First player'} starts.`;
    } else {
      room.phase = 'VOTING';
      room.statusBanner =
        'All 3 rounds complete! Everyone has spoken 3 times — vote for who you think is the Imposter!';
    }
  } else {
    const nextPlayer = room.players.find((p) => p.id === room.turnOrder[room.turnCursor]);
    room.statusBanner = `Round ${room.currentRound} of 3 · ${nextPlayer?.name ?? 'Player'}'s turn to give a clue.`;
  }
}

function detachSocket(ws: WebSocket) {
  const session = socketSession.get(ws);
  if (!session) return;
  socketSession.delete(ws);

  const room = rooms.get(session.roomCode);
  if (!room) return;
  const player = room.players.find((p) => p.id === session.playerId);
  if (!player) return;

  player.connected = false;
  player.ws = null;
  ensureHost(room);
  broadcastRoom(room);
}

function handleMessage(ws: WebSocket, msg: ClientMessage) {
  if (msg.type === 'room:create') {
    const cleanName = sanitizeName(msg.playerName);
    if (cleanName.length < 2) {
      sendError(ws, 'Please enter a name with at least 2 characters.');
      return;
    }

    const maxPlayers: 4 | 5 | 6 =
      msg.maxPlayers === 4 || msg.maxPlayers === 5 || msg.maxPlayers === 6
        ? msg.maxPlayers
        : 6;

    const roomCode = generateRoomCode();
    const playerId = crypto.randomUUID();
    const hostPlayer: ServerPlayer = {
      id: playerId,
      name: cleanName,
      seatIndex: 0,
      connected: true,
      isHost: true,
      readyForClues: false,
      clues: [],
      votedForId: null,
      score: 0,
      ws,
    };

    const room: ServerRoom = {
      roomCode,
      matchNumber: 0,
      phase: 'LOBBY',
      settings: {
        maxPlayers,
        categoryId: msg.categoryId || 'mix',
        showCategoryToImposter: Boolean(msg.showCategoryToImposter),
      },
      players: [hostPlayer],
      imposterId: null,
      secretWord: null,
      categoryName: null,
      usedWords: new Set<string>(),
      currentRound: 1,
      turnOrder: [],
      turnCursor: 0,
      imposterUnlocked: false,
      statusBanner: `Room ${roomCode} created! Share the code with up to ${maxPlayers} friends.`,
      lastActivityAt: Date.now(),
    };

    rooms.set(roomCode, room);
    socketSession.set(ws, { roomCode, playerId });
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'room:join') {
    const code = msg.roomCode.trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      sendError(ws, `No active room found for code "${code}".`);
      return;
    }

    // Reconnect by existing playerId if present
    if (msg.playerId) {
      const existing = room.players.find((p) => p.id === msg.playerId);
      if (existing) {
        existing.ws = ws;
        existing.connected = true;
        socketSession.set(ws, { roomCode: room.roomCode, playerId: existing.id });
        ensureHost(room);
        broadcastRoom(room);
        return;
      }
    }

    if (room.phase !== 'LOBBY') {
      sendError(ws, 'This game already started. Ask the host to start a new room or wait for lobby.');
      return;
    }

    if (room.players.length >= room.settings.maxPlayers) {
      sendError(ws, `Room is full (maximum ${room.settings.maxPlayers} players).`);
      return;
    }

    const cleanName = sanitizeName(msg.playerName);
    if (cleanName.length < 2) {
      sendError(ws, 'Please enter your name (at least 2 characters).');
      return;
    }

    const duplicate = room.players.some(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase(),
    );
    if (duplicate) {
      sendError(ws, `Someone named "${cleanName}" is already in this room. Try another name.`);
      return;
    }

    const playerId = crypto.randomUUID();
    const newPlayer: ServerPlayer = {
      id: playerId,
      name: cleanName,
      seatIndex: room.players.length,
      connected: true,
      isHost: false,
      readyForClues: false,
      clues: [],
      votedForId: null,
      score: 0,
      ws,
    };

    room.players.push(newPlayer);
    room.statusBanner = `${cleanName} joined the circle! (${room.players.length}/${room.settings.maxPlayers})`;
    socketSession.set(ws, { roomCode: room.roomCode, playerId });
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'room:reconnect') {
    const code = msg.roomCode.trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      sendError(ws, 'Your previous room has ended.');
      return;
    }
    const existing = room.players.find((p) => p.id === msg.playerId);
    if (!existing) {
      sendError(ws, 'Could not find your seat in that room.');
      return;
    }
    existing.ws = ws;
    existing.connected = true;
    socketSession.set(ws, { roomCode: room.roomCode, playerId: existing.id });
    ensureHost(room);
    broadcastRoom(room);
    return;
  }

  const session = socketSession.get(ws);
  if (!session) {
    sendError(ws, 'Not connected to any room.');
    return;
  }
  const room = rooms.get(session.roomCode);
  if (!room) {
    sendError(ws, 'Room no longer exists.');
    return;
  }
  const player = room.players.find((p) => p.id === session.playerId);
  if (!player) return;

  switch (msg.type) {
    case 'room:leave': {
      socketSession.delete(ws);
      room.players = room.players.filter((p) => p.id !== player.id);
      room.players.forEach((p, idx) => {
        p.seatIndex = idx;
      });
      sendMsg(ws, { type: 'room:left' });
      if (room.players.length === 0) {
        rooms.delete(room.roomCode);
      } else {
        ensureHost(room);
        if (room.phase !== 'LOBBY' && room.players.length < 3) {
          room.phase = 'LOBBY';
          room.imposterId = null;
          room.secretWord = null;
          room.statusBanner = `${player.name} left. Returned to lobby (need 3+ players).`;
        } else {
          room.statusBanner = `${player.name} left the room.`;
        }
        broadcastRoom(room);
      }
      break;
    }

    case 'room:update_settings': {
      if (!player.isHost || room.phase !== 'LOBBY') return;
      if (msg.maxPlayers && (msg.maxPlayers === 4 || msg.maxPlayers === 5 || msg.maxPlayers === 6)) {
        if (msg.maxPlayers >= room.players.length) {
          room.settings.maxPlayers = msg.maxPlayers;
        }
      }
      if (typeof msg.categoryId === 'string') {
        room.settings.categoryId = msg.categoryId;
      }
      if (typeof msg.showCategoryToImposter === 'boolean') {
        room.settings.showCategoryToImposter = msg.showCategoryToImposter;
      }
      broadcastRoom(room);
      break;
    }

    case 'game:start': {
      if (!player.isHost || room.phase !== 'LOBBY') return;
      if (room.players.length < 3) {
        sendError(ws, 'Need at least 3 players in the room to start!');
        return;
      }
      startNewMatch(room);
      broadcastRoom(room);
      break;
    }

    case 'game:ack_role': {
      if (room.phase !== 'ROLE_REVEAL') return;
      player.readyForClues = true;
      const allReady = room.players.every((p) => p.readyForClues || !p.connected);
      if (allReady) {
        room.phase = 'CLUE_ROUNDS';
        const firstPlayer = room.players.find((p) => p.id === room.turnOrder[0]);
        room.statusBanner = `Round 1 of 3! ${firstPlayer?.name ?? 'First player'} gives the first clue.`;
      } else {
        const waitingCount = room.players.filter((p) => !p.readyForClues && p.connected).length;
        room.statusBanner = `Waiting for ${waitingCount} player${waitingCount === 1 ? '' : 's'} to peek their card...`;
      }
      broadcastRoom(room);
      break;
    }

    case 'game:force_start_clues': {
      if (!player.isHost || room.phase !== 'ROLE_REVEAL') return;
      room.phase = 'CLUE_ROUNDS';
      const firstPlayer = room.players.find((p) => p.id === room.turnOrder[0]);
      room.statusBanner = `Round 1 of 3! ${firstPlayer?.name ?? 'First player'} gives the first clue.`;
      broadcastRoom(room);
      break;
    }

    case 'game:submit_clue': {
      if (room.phase !== 'CLUE_ROUNDS') return;
      const activeTurnId = room.turnOrder[room.turnCursor];
      if (player.id !== activeTurnId) {
        sendError(ws, 'Wait for your turn to give a clue!');
        return;
      }
      const cleanClue = msg.text.replace(/\s+/g, ' ').trim().slice(0, 32);
      if (!cleanClue) {
        sendError(ws, 'Enter a short clue word or tap "Spoken on Call".');
        return;
      }
      player.clues.push(cleanClue);
      advanceTurn(room);
      broadcastRoom(room);
      break;
    }

    case 'game:skip_turn': {
      if (!player.isHost || room.phase !== 'CLUE_ROUNDS') return;
      const activeTurnId = room.turnOrder[room.turnCursor];
      const activePlayer = room.players.find((p) => p.id === activeTurnId);
      if (activePlayer) {
        activePlayer.clues.push('Skipped');
      }
      advanceTurn(room);
      broadcastRoom(room);
      break;
    }

    case 'game:cast_vote': {
      if (room.phase !== 'VOTING') return;
      const targetExists = room.players.some((p) => p.id === msg.targetId);
      if (!targetExists) return;
      player.votedForId = msg.targetId;

      const allVoted = room.players.every((p) => p.votedForId !== null || !p.connected);
      if (allVoted) {
        room.phase = 'IMPOSTER_UNLOCK';
        room.statusBanner =
          'Votes are locked in! Now the real Imposter must unlock their card and reveal themselves!';
      } else {
        const remaining = room.players.filter((p) => p.votedForId === null && p.connected).length;
        room.statusBanner = `${remaining} player${remaining === 1 ? '' : 's'} still voting...`;
      }
      broadcastRoom(room);
      break;
    }

    case 'game:unlock_imposter': {
      if (room.phase !== 'IMPOSTER_UNLOCK') return;
      if (player.id !== room.imposterId) {
        sendError(ws, 'Only the real Imposter can unlock this card!');
        return;
      }
      room.imposterUnlocked = true;
      room.phase = 'ROUND_RESULT';

      const { caughtByGroup } = computeVoteTally(room);
      if (caughtByGroup) {
        for (const p of room.players) {
          if (p.id !== room.imposterId) {
            p.score += p.votedForId === room.imposterId ? 2 : 1;
          }
        }
        room.statusBanner = `${player.name} unlocked their card: "Main Imposter Hoon!" — The group caught them!`;
      } else {
        player.score += 3;
        room.statusBanner = `${player.name} unlocked their card: "Main Imposter Hoon!" — Imposter fooled the group (+3 pts)!`;
      }
      broadcastRoom(room);
      break;
    }

    case 'game:next_round': {
      if (!player.isHost) return;
      if (room.phase !== 'ROUND_RESULT' && room.phase !== 'LOBBY') return;
      if (room.players.length < 3) {
        room.phase = 'LOBBY';
        room.statusBanner = 'Need at least 3 players to start the next match.';
      } else {
        startNewMatch(room);
      }
      broadcastRoom(room);
      break;
    }
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(String(raw)) as ClientMessage;
        handleMessage(ws, parsed);
      } catch {
        sendError(ws, 'Invalid message format.');
      }
    });

    ws.on('close', () => {
      detachSocket(ws);
    });
  });

  // Periodic stale room cleanup (rooms idle > 2 hours)
  setInterval(() => {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.lastActivityAt < cutoff) {
        rooms.delete(code);
      }
    }
  }, 10 * 60 * 1000);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Imposter Circle server listening on port ${port}`);
  });
}

startServer();
