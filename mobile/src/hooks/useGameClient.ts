import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GameStateView } from '../types';

const STORAGE_KEYS = {
  serverUrl: 'cc_server_url',
  playerName: 'cc_player_name',
  crest: 'cc_crest',
  session: 'cc_session',
};

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

const DEFAULT_ENV_SERVER_URL = (process.env.EXPO_PUBLIC_SERVER_URL || '').trim();
const FALLBACK_SERVER_URL =
  DEFAULT_ENV_SERVER_URL ||
  (Platform.OS === 'web' ? 'ws://localhost:3001' : 'ws://192.168.1.100:3001');

function isLocalHostOrIp(host: string): boolean {
  const bare = host.split(':')[0].toLowerCase();
  if (bare === 'localhost' || bare === '127.0.0.1') return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(bare)) return true;
  return false;
}

export function normalizeWsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return FALLBACK_SERVER_URL;
  }
  if (trimmed.startsWith('ws://') || trimmed.startsWith('wss://')) {
    return trimmed;
  }
  if (trimmed.startsWith('https://')) {
    return trimmed.replace(/^https:\/\//, 'wss://');
  }
  if (trimmed.startsWith('http://')) {
    return trimmed.replace(/^http:\/\//, 'ws://');
  }
  // Use secure wss:// for public domain hostnames; ws://:3001 for local LAN IPs / localhost
  if (isLocalHostOrIp(trimmed)) {
    const hasPort = /:\d+/.test(trimmed);
    return `ws://${trimmed}${hasPort ? '' : ':3001'}`;
  }
  return `wss://${trimmed}`;
}

interface StoredSession {
  roomCode: string;
  token: string;
  playerId: string;
  serverUrl: string;
}

export function useGameClient() {
  const wsRef = useRef<WebSocket | null>(null);
  const connectedUrlRef = useRef<string | null>(null);
  const pendingActionRef = useRef<object | null>(null);

  const [serverUrl, setServerUrlState] = useState<string>(FALLBACK_SERVER_URL);
  const [playerName, setPlayerNameState] = useState<string>('');
  const [crest, setCrestState] = useState<string>('🦇');
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [gameState, setGameState] = useState<GameStateView | null>(null);
  const [lastSession, setLastSession] = useState<StoredSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Load saved preferences on launch
  useEffect(() => {
    (async () => {
      try {
        const [savedUrl, savedName, savedCrest, savedSession] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.serverUrl),
          AsyncStorage.getItem(STORAGE_KEYS.playerName),
          AsyncStorage.getItem(STORAGE_KEYS.crest),
          AsyncStorage.getItem(STORAGE_KEYS.session),
        ]);
        if (savedUrl) setServerUrlState(savedUrl);
        if (savedName) setPlayerNameState(savedName);
        if (savedCrest) setCrestState(savedCrest);
        if (savedSession) {
          try {
            setLastSession(JSON.parse(savedSession));
          } catch {
            // ignore corrupted session
          }
        }
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  const setServerUrl = useCallback((url: string) => {
    setServerUrlState(url);
    AsyncStorage.setItem(STORAGE_KEYS.serverUrl, url).catch(() => {});
  }, []);

  const setPlayerName = useCallback((name: string) => {
    setPlayerNameState(name);
    AsyncStorage.setItem(STORAGE_KEYS.playerName, name).catch(() => {});
  }, []);

  const setCrest = useCallback((nextCrest: string) => {
    setCrestState(nextCrest);
    AsyncStorage.setItem(STORAGE_KEYS.crest, nextCrest).catch(() => {});
  }, []);

  const clearError = useCallback(() => setErrorMessage(null), []);

  const closeSocket = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, []);

  useEffect(() => () => closeSocket(), [closeSocket]);

  const sendRaw = useCallback((payload: object) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const connectAndSend = useCallback(
    (targetRawUrl: string, payload: object) => {
      const url = normalizeWsUrl(targetRawUrl);
      setServerUrl(url);
      setErrorMessage(null);
      pendingActionRef.current = payload;

      if (
        wsRef.current &&
        wsRef.current.readyState === WebSocket.OPEN &&
        connectedUrlRef.current === url
      ) {
        sendRaw(payload);
        pendingActionRef.current = null;
        return;
      }

      closeSocket();
      connectedUrlRef.current = url;
      setStatus('connecting');

      let ws: WebSocket;
      try {
        ws = new WebSocket(url);
      } catch {
        setStatus('error');
        setErrorMessage(`Invalid server address: ${url}`);
        return;
      }
      wsRef.current = ws;

      const connectTimeout = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          closeSocket();
          setStatus('error');
          setErrorMessage(
            `Could not reach Bite server at ${url}. Confirm your phone and server share Wi-Fi.`
          );
        }
      }, 6500);

      ws.onopen = () => {
        clearTimeout(connectTimeout);
        setStatus('connected');
        if (pendingActionRef.current) {
          ws.send(JSON.stringify(pendingActionRef.current));
          pendingActionRef.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.type === 'SESSION') {
            const session: StoredSession = {
              roomCode: msg.roomCode,
              token: msg.token,
              playerId: msg.playerId,
              serverUrl: url,
            };
            setLastSession(session);
            AsyncStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session)).catch(() => {});
          } else if (msg.type === 'STATE_UPDATE') {
            setGameState(msg.state as GameStateView);
            setErrorMessage(null);
          } else if (msg.type === 'LEFT_ROOM') {
            setGameState(null);
            setLastSession(null);
            AsyncStorage.removeItem(STORAGE_KEYS.session).catch(() => {});
          } else if (msg.type === 'ERROR') {
            setErrorMessage(msg.message || 'An arcane error occurred.');
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onerror = () => {
        clearTimeout(connectTimeout);
        setStatus('error');
        setErrorMessage(
          `Connection failed to ${url}. Make sure the Bite server is running.`
        );
      };

      ws.onclose = () => {
        clearTimeout(connectTimeout);
        wsRef.current = null;
        setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    },
    [closeSocket, sendRaw, setServerUrl]
  );

  const createRoom = useCallback(
    (name: string, chosenCrest: string, urlOverride?: string) => {
      const cleanName = name.trim() || 'Lord Host';
      setPlayerName(cleanName);
      setCrest(chosenCrest);
      connectAndSend(urlOverride || serverUrl, {
        type: 'CREATE_ROOM',
        name: cleanName,
        crest: chosenCrest,
      });
    },
    [connectAndSend, serverUrl, setCrest, setPlayerName]
  );

  const joinRoom = useCallback(
    (code: string, name: string, chosenCrest: string, urlOverride?: string, token?: string) => {
      const cleanCode = code.trim().toUpperCase();
      if (!cleanCode) {
        setErrorMessage('Enter a 4-letter parlor seal code.');
        return;
      }
      const cleanName = name.trim() || 'Noble Guest';
      setPlayerName(cleanName);
      setCrest(chosenCrest);
      connectAndSend(urlOverride || serverUrl, {
        type: 'JOIN_ROOM',
        code: cleanCode,
        name: cleanName,
        crest: chosenCrest,
        token,
      });
    },
    [connectAndSend, serverUrl, setCrest, setPlayerName]
  );

  const resumeLastSession = useCallback(() => {
    if (!lastSession) return;
    connectAndSend(lastSession.serverUrl, {
      type: 'JOIN_ROOM',
      code: lastSession.roomCode,
      name: playerName || 'Returning Noble',
      crest,
      token: lastSession.token,
    });
  }, [connectAndSend, crest, lastSession, playerName]);

  const dismissLastSession = useCallback(() => {
    setLastSession(null);
    AsyncStorage.removeItem(STORAGE_KEYS.session).catch(() => {});
  }, []);

  const addBot = useCallback(() => sendRaw({ type: 'ADD_BOT' }), [sendRaw]);
  const removeBot = useCallback(
    (botId: string) => sendRaw({ type: 'REMOVE_BOT', botId }),
    [sendRaw]
  );
  const setTimer = useCallback(
    (seconds: number) => sendRaw({ type: 'SET_TIMER', seconds }),
    [sendRaw]
  );
  const setExpansion = useCallback(
    (payload: {
      revenantEnabled?: boolean;
      ghostEnabled?: boolean;
      necromancerEnabled?: boolean;
      krampusEnabled?: boolean;
      werewolfEnabled?: boolean;
    }) => sendRaw({ type: 'SET_EXPANSION', ...payload }),
    [sendRaw]
  );
  const useFruitCake = useCallback(
    () => sendRaw({ type: 'USE_FRUIT_CAKE' }),
    [sendRaw]
  );
  const useWolfsbane = useCallback(
    () => sendRaw({ type: 'USE_WOLFSBANE' }),
    [sendRaw]
  );
  const chooseHybridDeck = useCallback(
    (deckChoice: 'main' | 'wolf' | 'both') =>
      sendRaw({ type: 'CHOOSE_HYBRID_DECK', deckChoice }),
    [sendRaw]
  );
  const startGame = useCallback(() => sendRaw({ type: 'START_GAME' }), [sendRaw]);
  const submitDraftPick = useCallback(
    (cardUid: string, targetPlayerId?: string) =>
      sendRaw({ type: 'SUBMIT_DRAFT_PICK', cardUid, targetPlayerId }),
    [sendRaw]
  );
  const unselectDraftPick = useCallback(
    (targetPlayerId?: string) => sendRaw({ type: 'UNSELECT_DRAFT_PICK', targetPlayerId }),
    [sendRaw]
  );
  const submitPlayCards = useCallback(
    (assignments: { cardUid: string; targetId: string }[], targetPlayerId?: string) =>
      sendRaw({ type: 'SUBMIT_PLAY_CARDS', assignments, targetPlayerId }),
    [sendRaw]
  );
  const unselectPlayCards = useCallback(
    () => sendRaw({ type: 'UNSELECT_PLAY_CARDS' }),
    [sendRaw]
  );
  const playDaylight = useCallback(() => sendRaw({ type: 'PLAY_DAYLIGHT' }), [sendRaw]);
  const skipDaylight = useCallback(() => sendRaw({ type: 'SKIP_DAYLIGHT' }), [sendRaw]);
  const triggerKeepDown = useCallback(
    (action: 'bait' | 'mob' | 'vervain_round' | 'vervain_curse' | 'hallucination' | 'horror') =>
      sendRaw({ type: 'TRIGGER_KEEP_DOWN', action }),
    [sendRaw]
  );
  const skipPreResolve = useCallback(
    () => sendRaw({ type: 'SKIP_PRE_RESOLVE' }),
    [sendRaw]
  );
  const submitChoice = useCallback(
    (
      promptId: string,
      choice: {
        targetId?: string;
        targetIds?: string[];
        cardUid?: string;
        flipRole?: boolean;
        skip?: boolean;
        healTarget?: 'wound' | 'bite';
        useSilverBullet?: boolean;
      }
    ) => sendRaw({ type: 'SUBMIT_CHOICE', promptId, choice }),
    [sendRaw]
  );
  const useFeed = useCallback(
    (targetId: string) => sendRaw({ type: 'USE_FEED', targetId }),
    [sendRaw]
  );
  const useVervainCurse = useCallback(
    () => sendRaw({ type: 'USE_VERVAIN_CURSE' }),
    [sendRaw]
  );
  const removeStatusWithHoly = useCallback(
    (statusCardId: 'haunted' | 'vengeance') =>
      sendRaw({ type: 'REMOVE_STATUS_WITH_HOLY', statusCardId }),
    [sendRaw]
  );
  const readyNextRound = useCallback(
    () => sendRaw({ type: 'READY_NEXT_ROUND' }),
    [sendRaw]
  );
  const playAgain = useCallback(() => sendRaw({ type: 'PLAY_AGAIN' }), [sendRaw]);
  const leaveRoom = useCallback(() => {
    if (!sendRaw({ type: 'LEAVE_ROOM' })) {
      setGameState(null);
      setLastSession(null);
      AsyncStorage.removeItem(STORAGE_KEYS.session).catch(() => {});
    }
    closeSocket();
  }, [closeSocket, sendRaw]);

  return {
    hydrated,
    serverUrl,
    setServerUrl,
    playerName,
    setPlayerName,
    crest,
    setCrest,
    status,
    errorMessage,
    clearError,
    gameState,
    lastSession,
    createRoom,
    joinRoom,
    resumeLastSession,
    dismissLastSession,
    addBot,
    removeBot,
    setTimer,
    setExpansion,
    useFruitCake,
    useWolfsbane,
    chooseHybridDeck,
    startGame,
    submitDraftPick,
    unselectDraftPick,
    submitPlayCards,
    unselectPlayCards,
    playDaylight,
    skipDaylight,
    triggerKeepDown,
    skipPreResolve,
    submitChoice,
    useFeed,
    useVervainCurse,
    removeStatusWithHoly,
    readyNextRound,
    playAgain,
    leaveRoom,
  };
}
