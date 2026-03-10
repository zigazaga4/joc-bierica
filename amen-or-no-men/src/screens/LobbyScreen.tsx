import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { GameState } from '../lib/useGame';

type Props = {
  game: GameState;
};

export default function LobbyScreen({ game }: Props) {
  const { room, players, isHost } = game;
  if (!room) return null;

  const copyCode = () => {
    Clipboard.setStringAsync(room.code);
    Alert.alert('Copied!', `Room code ${room.code} copied to clipboard.`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Waiting Room</Text>

      {/* Room code */}
      <TouchableOpacity style={styles.codeBox} onPress={copyCode}>
        <Text style={styles.codeLabel}>ROOM CODE</Text>
        <Text style={styles.code}>{room.code}</Text>
        <Text style={styles.tapHint}>tap to copy</Text>
      </TouchableOpacity>

      {/* Player list */}
      <Text style={styles.sectionLabel}>PLAYERS ({players.length})</Text>
      <FlatList
        data={players}
        keyExtractor={item => item.identity.toHexString()}
        style={styles.playerList}
        renderItem={({ item }) => (
          <View style={styles.playerRow}>
            <Text style={styles.playerName}>
              {item.name}
              {item.isHost ? '  👑' : ''}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No players yet…</Text>
        }
      />

      {/* Host controls */}
      {isHost ? (
        <>
          <Text style={styles.hostHint}>
            Share the code with friends. Start when ready.
          </Text>
          <TouchableOpacity
            style={[styles.startBtn, players.length < 2 && styles.startBtnDisabled]}
            onPress={() => {
              if (players.length < 2) {
                Alert.alert('Not enough players', 'You need at least 2 players to start.');
                return;
              }
              game.startGame();
            }}
          >
            <Text style={styles.startBtnText}>Start Game →</Text>
          </TouchableOpacity>
        </>
      ) : (
        <Text style={styles.waitingText}>Waiting for host to start…</Text>
      )}

      <TouchableOpacity onPress={game.leaveRoom} style={styles.leaveBtn}>
        <Text style={styles.leaveBtnText}>Leave Room</Text>
      </TouchableOpacity>
    </View>
  );
}

const GOLD = '#D4AF37';
const DARK = '#0D0D1E';
const CARD = '#16163A';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  header: {
    color: GOLD,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 24,
  },
  codeBox: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: GOLD,
    paddingVertical: 20,
    alignItems: 'center',
    marginBottom: 28,
  },
  codeLabel: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 3,
    fontWeight: '700',
  },
  code: {
    color: '#fff',
    fontSize: 52,
    fontWeight: '900',
    letterSpacing: 8,
    marginVertical: 4,
  },
  tapHint: {
    color: '#555',
    fontSize: 12,
  },
  sectionLabel: {
    color: GOLD,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '700',
    marginBottom: 8,
  },
  playerList: {
    flex: 1,
    marginBottom: 12,
  },
  playerRow: {
    backgroundColor: CARD,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  playerName: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  emptyText: {
    color: '#555',
    textAlign: 'center',
    marginTop: 20,
  },
  hostHint: {
    color: '#888',
    textAlign: 'center',
    fontSize: 13,
    marginBottom: 12,
  },
  startBtn: {
    backgroundColor: GOLD,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 12,
  },
  startBtnDisabled: {
    opacity: 0.4,
  },
  startBtnText: {
    color: '#000',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
  waitingText: {
    color: '#888',
    textAlign: 'center',
    fontSize: 15,
    marginBottom: 16,
  },
  leaveBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  leaveBtnText: {
    color: '#e87373',
    fontSize: 15,
  },
});
