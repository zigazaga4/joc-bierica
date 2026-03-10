import { useCallback, useEffect, useRef, useState } from 'react';
import { Identity } from 'spacetimedb';
import { DbConnection } from '../module_bindings';
import type { Card, Player, Room, Vote } from '../module_bindings/types';
import { initConnection, disconnectAndReset } from './connection';

export type Screen = 'home' | 'lobby' | 'game' | 'end';

const ROOM_CODE_KEY  = 'amen_room_code';
const PLAYER_NAME_KEY = 'amen_player_name';

export type GameState = {
  conn: DbConnection | null;
  myIdentity: Identity | null;
  connecting: boolean;
  isReconnecting: boolean;
  connectionError: string | null;

  cards: Card[];
  room: Room | null;
  players: Player[];
  votes: Vote[];

  screen: Screen;
  isHost: boolean;
  myPlayer: Player | null;

  createRoom: (name: string) => void;
  joinRoom: (code: string, name: string) => void;
  startGame: () => void;
  submitVote: (isAmen: boolean) => void;
  revealVotes: () => void;
  nextCard: () => void;
  endGame: () => void;
  leaveRoom: () => void;
  clearError: () => void;
};

function idStr(id: Identity | undefined | null): string {
  return id?.toHexString() ?? '';
}

// Holds references to every active listener so we can cleanly remove them
type Listeners = {
  cardInsert: Parameters<DbConnection['db']['card']['onInsert']>[0];
  cardUpdate: Parameters<DbConnection['db']['card']['onUpdate']>[0];
  cardDelete: Parameters<DbConnection['db']['card']['onDelete']>[0];
  roomUpdate: Parameters<DbConnection['db']['room']['onUpdate']>[0];
  playerInsert: Parameters<DbConnection['db']['player']['onInsert']>[0];
  playerUpdate: Parameters<DbConnection['db']['player']['onUpdate']>[0];
  playerDelete: Parameters<DbConnection['db']['player']['onDelete']>[0];
  voteInsert: Parameters<DbConnection['db']['vote']['onInsert']>[0];
  voteUpdate: Parameters<DbConnection['db']['vote']['onUpdate']>[0];
  voteDelete: Parameters<DbConnection['db']['vote']['onDelete']>[0];
};

export function useGame(): GameState {
  const [conn, setConn] = useState<DbConnection | null>(null);
  const [myIdentity, setMyIdentity] = useState<Identity | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [cards, setCards] = useState<Card[]>([]);
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);

  const connRef = useRef<DbConnection | null>(null);
  const myIdRef = useRef<Identity | null>(null);
  const subRef = useRef<{ unsubscribe: () => void } | null>(null);
  const listenersRef = useRef<Listeners | null>(null);
  const hasConnectedBeforeRef = useRef(false);

  // Set to true between calling create/join and receiving our player row
  const waitingRef = useRef(false);
  // One-time listener registered at connection time to detect our room
  const waitListenerRef = useRef<Parameters<DbConnection['db']['player']['onInsert']>[0] | null>(null);
  // Temporary subscription to player table so ReducerResult delivers the player insert
  const waitSubRef = useRef<{ unsubscribe: () => void } | null>(null);

  useEffect(() => { connRef.current = conn; }, [conn]);
  useEffect(() => { myIdRef.current = myIdentity; }, [myIdentity]);

  // ─── Remove any previously registered room listeners ─────────────────────────
  const removeListeners = useCallback((c: DbConnection) => {
    const l = listenersRef.current;
    if (!l) return;
    c.db.card.removeOnInsert(l.cardInsert);
    c.db.card.removeOnUpdate(l.cardUpdate);
    c.db.card.removeOnDelete(l.cardDelete);
    c.db.room.removeOnUpdate(l.roomUpdate);
    c.db.player.removeOnInsert(l.playerInsert);
    c.db.player.removeOnUpdate(l.playerUpdate);
    c.db.player.removeOnDelete(l.playerDelete);
    c.db.vote.removeOnInsert(l.voteInsert);
    c.db.vote.removeOnUpdate(l.voteUpdate);
    c.db.vote.removeOnDelete(l.voteDelete);
    listenersRef.current = null;
  }, []);

  // ─── Subscribe to a room + register clean listeners ──────────────────────────
  const subscribeToRoom = useCallback((connection: DbConnection, roomCode: string) => {
    // Tear down previous subscription and listeners
    if (subRef.current) {
      subRef.current.unsubscribe();
      subRef.current = null;
    }
    removeListeners(connection);

    setCards([]);
    setRoom(null);
    setPlayers([]);
    setVotes([]);

    // Subscribe using SQL strings (matches SpacetimeDB docs exactly)
    const handle = connection
      .subscriptionBuilder()
      .onApplied(() => {
        setCards([...connection.db.card.iter()].sort((a, b) => a.id - b.id));
        const updatedRoom = [...connection.db.room.iter()][0] ?? null;
        setRoom(updatedRoom);
        setPlayers([...connection.db.player.iter()].filter(p => p.roomCode === roomCode));
        setVotes([...connection.db.vote.iter()].filter(v => v.roomCode === roomCode));
        // Clear saved room code if the room is gone or ended
        if (!updatedRoom || updatedRoom.status === 'ended') {
          localStorage.removeItem(ROOM_CODE_KEY);
          localStorage.removeItem(PLAYER_NAME_KEY);
        }
        setIsReconnecting(false);
      })
      .onError(_ctx => {
        setConnectionError('Eroare de conexiune. Încearcă să reintrați în cameră.');
      })
      .subscribe([
        'SELECT * FROM card',
        `SELECT * FROM room WHERE code = '${roomCode}'`,
        'SELECT * FROM player',
        'SELECT * FROM vote',
      ]);

    subRef.current = handle;

    // Build and store listener references so we can remove them later
    const cardInsert: Listeners['cardInsert'] = (_ctx, card) => {
      setCards(prev =>
        [...prev.filter(c => c.id !== card.id), card].sort((a, b) => a.id - b.id)
      );
    };
    const cardUpdate: Listeners['cardUpdate'] = (_ctx, _old, card) => {
      setCards(prev => prev.map(c => c.id === card.id ? card : c));
    };
    const cardDelete: Listeners['cardDelete'] = (_ctx, card) => {
      setCards(prev => prev.filter(c => c.id !== card.id));
    };

    const roomUpdate: Listeners['roomUpdate'] = (_ctx, _old, updated) => {
      if (updated.code === roomCode) setRoom(updated);
    };

    const playerInsert: Listeners['playerInsert'] = (_ctx, p) => {
      if (p.roomCode !== roomCode) return;
      setPlayers(prev => {
        const without = prev.filter(x => idStr(x.identity) !== idStr(p.identity));
        return [...without, p];
      });
    };
    const playerUpdate: Listeners['playerUpdate'] = (_ctx, _old, p) => {
      if (p.roomCode !== roomCode) return;
      setPlayers(prev => prev.map(x => idStr(x.identity) === idStr(p.identity) ? p : x));
    };
    const playerDelete: Listeners['playerDelete'] = (_ctx, p) => {
      setPlayers(prev => prev.filter(x => idStr(x.identity) !== idStr(p.identity)));
    };

    const voteInsert: Listeners['voteInsert'] = (_ctx, v) => {
      if (v.roomCode !== roomCode) return;
      setVotes(prev => {
        const without = prev.filter(x => idStr(x.playerIdentity) !== idStr(v.playerIdentity));
        return [...without, v];
      });
    };
    const voteUpdate: Listeners['voteUpdate'] = (_ctx, _old, v) => {
      if (v.roomCode !== roomCode) return;
      setVotes(prev => {
        const without = prev.filter(x => idStr(x.playerIdentity) !== idStr(v.playerIdentity));
        return [...without, v];
      });
    };
    const voteDelete: Listeners['voteDelete'] = (_ctx, v) => {
      setVotes(prev => prev.filter(x => idStr(x.playerIdentity) !== idStr(v.playerIdentity)));
    };

    // Register all listeners
    connection.db.card.onInsert(cardInsert);
    connection.db.card.onUpdate(cardUpdate);
    connection.db.card.onDelete(cardDelete);
    connection.db.room.onUpdate(roomUpdate);
    connection.db.player.onInsert(playerInsert);
    connection.db.player.onUpdate(playerUpdate);
    connection.db.player.onDelete(playerDelete);
    connection.db.vote.onInsert(voteInsert);
    connection.db.vote.onUpdate(voteUpdate);
    connection.db.vote.onDelete(voteDelete);

    // Save references for future cleanup
    listenersRef.current = {
      cardInsert, cardUpdate, cardDelete,
      roomUpdate,
      playerInsert, playerUpdate, playerDelete,
      voteInsert, voteUpdate, voteDelete,
    };
  }, [removeListeners]);

  // ─── Initialize connection once on mount ─────────────────────────────────────
  useEffect(() => {
    const connection = initConnection(
      (identity, _token) => {
        hasConnectedBeforeRef.current = true;

        setMyIdentity(identity);
        myIdRef.current = identity;
        setConn(connection);
        connRef.current = connection;
        setConnecting(false);

        // One-time listener: fires when OUR player row appears (create/join/rejoin)
        const waitListener: Parameters<DbConnection['db']['player']['onInsert']>[0] = (
          _ctx,
          player
        ) => {
          if (!waitingRef.current) return;
          if (idStr(player.identity) !== idStr(myIdRef.current)) return;
          waitingRef.current = false;
          connection.db.player.removeOnInsert(waitListener);
          waitListenerRef.current = null;
          if (waitSubRef.current) {
            waitSubRef.current.unsubscribe();
            waitSubRef.current = null;
          }
          localStorage.setItem(ROOM_CODE_KEY, player.roomCode);
          subscribeToRoom(connection, player.roomCode);
        };
        waitListenerRef.current = waitListener;
        connection.db.player.onInsert(waitListener);

        // Whether this is a WebSocket reconnect OR a fresh page load,
        // try to rejoin the room we were in (saved in localStorage)
        const savedCode = localStorage.getItem(ROOM_CODE_KEY);
        const savedName = localStorage.getItem(PLAYER_NAME_KEY);
        if (savedCode && savedName) {
          setIsReconnecting(true);
          waitingRef.current = true;
          waitSubRef.current = connection.subscriptionBuilder().subscribe(['SELECT * FROM player']);
          connection.reducers.rejoinRoom({ roomCode: savedCode, name: savedName });
          // If rejoin fails (room ended, etc.), give up after 5s
          setTimeout(() => {
            if (waitingRef.current) {
              waitingRef.current = false;
              setIsReconnecting(false);
              localStorage.removeItem(ROOM_CODE_KEY);
              localStorage.removeItem(PLAYER_NAME_KEY);
            }
          }, 5000);
          return;
        }
      },
      (err) => {
        setConnectionError(err.message);
        setConnecting(false);
      }
    );

    return () => {
      if (waitSubRef.current) {
        waitSubRef.current.unsubscribe();
        waitSubRef.current = null;
      }
      disconnectAndReset();
    };
  }, [subscribeToRoom]);

  // ─── Actions ─────────────────────────────────────────────────────────────────

  const createRoom = useCallback((name: string) => {
    const c = connRef.current;
    if (!c) return;
    localStorage.setItem(PLAYER_NAME_KEY, name);
    waitingRef.current = true;
    waitSubRef.current = c.subscriptionBuilder().subscribe(['SELECT * FROM player']);
    c.reducers.createRoom({ name });
  }, []);

  const joinRoom = useCallback((code: string, name: string) => {
    const c = connRef.current;
    if (!c) return;
    localStorage.setItem(PLAYER_NAME_KEY, name);
    waitingRef.current = true;
    waitSubRef.current = c.subscriptionBuilder().subscribe(['SELECT * FROM player']);
    c.reducers.joinRoom({ roomCode: code.toUpperCase(), name });
  }, []);

  const startGame = useCallback(() => {
    connRef.current?.reducers.startGame({});
  }, []);

  const submitVote = useCallback((isAmen: boolean) => {
    connRef.current?.reducers.submitVote({ isAmen });
  }, []);

  const revealVotes = useCallback(() => {
    connRef.current?.reducers.revealVotes({});
  }, []);

  const nextCard = useCallback(() => {
    connRef.current?.reducers.nextCard({});
  }, []);

  const endGame = useCallback(() => {
    connRef.current?.reducers.endGame({});
  }, []);

  const leaveRoom = useCallback(() => {
    localStorage.removeItem(ROOM_CODE_KEY);
    localStorage.removeItem(PLAYER_NAME_KEY);
    const c = connRef.current;
    if (c) {
      c.reducers.leaveRoom({});
      removeListeners(c);
    }
    if (waitSubRef.current) {
      waitSubRef.current.unsubscribe();
      waitSubRef.current = null;
    }
    if (subRef.current) {
      subRef.current.unsubscribe();
      subRef.current = null;
    }
    setCards([]);
    setRoom(null);
    setPlayers([]);
    setVotes([]);
  }, [removeListeners]);

  const clearError = useCallback(() => setConnectionError(null), []);

  // ─── Derived state ────────────────────────────────────────────────────────────
  const myPlayer = players.find(p => idStr(p.identity) === idStr(myIdentity)) ?? null;
  const isHost = myPlayer?.isHost ?? false;

  let screen: Screen = 'home';
  if (room) {
    if (room.status === 'waiting') screen = 'lobby';
    else if (room.status === 'playing') screen = 'game';
    else screen = 'end';
  }

  return {
    conn,
    myIdentity,
    connecting,
    isReconnecting,
    connectionError,
    cards,
    room,
    players,
    votes,
    screen,
    isHost,
    myPlayer,
    createRoom,
    joinRoom,
    startGame,
    submitVote,
    revealVotes,
    nextCard,
    endGame,
    leaveRoom,
    clearError,
  };
}
