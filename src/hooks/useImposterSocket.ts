import { useCallback, useEffect, useRef, useState } from 'react';
import { partySound } from '../audio/soundEngine';
import type { ClientMessage, RoomSnapshot, ServerMessage } from '../types/imposter';

const SESSION_KEY = 'imposter-circle-session-v1';

interface StoredSession {
  roomCode: string;
  playerId: string;
}

function readStoredSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (parsed.roomCode && parsed.playerId) {
      return { roomCode: parsed.roomCode, playerId: parsed.playerId };
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredSession(session: StoredSession | null) {
  try {
    if (!session) {
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function useImposterSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const prevStateRef = useRef<RoomSnapshot | null>(null);
  const unmountedRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [roomState, setRoomState] = useState<RoomSnapshot | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const sendMessage = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setErrorText('Connecting to game server... please try again in a second.');
      return;
    }
    setErrorText(null);
    ws.send(JSON.stringify(msg));
  }, []);

  const connect = useCallback(() => {
    if (unmountedRef.current) return;
    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      if (unmountedRef.current) return;
      setConnected(true);
      setErrorText(null);

      const saved = readStoredSession();
      if (saved) {
        ws.send(
          JSON.stringify({
            type: 'room:reconnect',
            roomCode: saved.roomCode,
            playerId: saved.playerId,
          } satisfies ClientMessage),
        );
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as ServerMessage;
        if (msg.type === 'room:state') {
          const next = msg.state;
          const prev = prevStateRef.current;

          saveStoredSession({
            roomCode: next.roomCode,
            playerId: next.myPlayerId,
          });

          // Audio cues on real server state transitions
          if (prev) {
            if (next.players.length > prev.players.length) {
              partySound.playJoin();
            }
            if (next.phase === 'CLUE_ROUNDS' && prev.phase === 'ROLE_REVEAL') {
              partySound.playTurnChime();
            } else if (
              next.phase === 'CLUE_ROUNDS' &&
              next.turnPlayerId !== prev.turnPlayerId
            ) {
              if (next.turnPlayerId === next.myPlayerId) {
                partySound.playTurnChime();
              } else {
                partySound.playClueSubmit();
              }
            } else if (next.phase === 'VOTING' && prev.phase === 'CLUE_ROUNDS') {
              partySound.playTurnChime();
            } else if (next.phase === 'ROUND_RESULT' && prev.phase === 'IMPOSTER_UNLOCK') {
              if (next.revealSummary?.caughtByGroup) {
                partySound.playGroupWin();
              } else {
                partySound.playImposterUnlock();
              }
            }
          }

          prevStateRef.current = next;
          setRoomState(next);
          setErrorText(null);
        } else if (msg.type === 'room:error') {
          setErrorText(msg.message);
          if (/ended|seat|no active room/i.test(msg.message)) {
            saveStoredSession(null);
          }
        } else if (msg.type === 'room:left') {
          saveStoredSession(null);
          prevStateRef.current = null;
          setRoomState(null);
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onclose = () => {
      if (unmountedRef.current) return;
      setConnected(false);
      wsRef.current = null;
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, 1500);
    };
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    connect();
    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [connect]);

  return {
    connected,
    roomState,
    errorText,
    clearError: () => setErrorText(null),
    sendMessage,
  };
}
