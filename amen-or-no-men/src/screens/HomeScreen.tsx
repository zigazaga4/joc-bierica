import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { GameState } from '../lib/useGame';

type Props = {
  game: GameState;
};

export default function HomeScreen({ game }: Props) {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [showJoin, setShowJoin] = useState(false);

  const handleCreate = () => {
    if (!name.trim()) {
      Alert.alert('Missing name', 'Please enter your name first.');
      return;
    }
    game.createRoom(name.trim());
  };

  const handleJoin = () => {
    if (!name.trim()) {
      Alert.alert('Missing name', 'Please enter your name first.');
      return;
    }
    if (joinCode.trim().length !== 4) {
      Alert.alert('Invalid code', 'Room code must be 4 letters.');
      return;
    }
    game.joinRoom(joinCode.trim(), name.trim());
    setShowJoin(false);
  };

  if (game.connecting) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={GOLD} />
        <Text style={styles.loadingText}>Connecting…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Title */}
      <View style={styles.titleBlock}>
        <Text style={styles.emoji}>✝️</Text>
        <Text style={styles.title}>Amen</Text>
        <Text style={styles.titleSub}>or No Men</Text>
        <Text style={styles.subtitle}>
          One question. Every voice. Let the church decide.
        </Text>
      </View>

      {/* Name input */}
      <View style={styles.inputBlock}>
        <Text style={styles.label}>YOUR NAME</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Enter your name"
          placeholderTextColor="#555"
          maxLength={20}
          autoCapitalize="words"
        />
      </View>

      {/* Buttons */}
      <TouchableOpacity style={styles.primaryBtn} onPress={handleCreate}>
        <Text style={styles.primaryBtnText}>Create Room</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.secondaryBtn} onPress={() => setShowJoin(true)}>
        <Text style={styles.secondaryBtnText}>Join Room</Text>
      </TouchableOpacity>

      {/* Error */}
      {game.connectionError && (
        <TouchableOpacity onPress={game.clearError}>
          <Text style={styles.errorText}>⚠️ {game.connectionError} (tap to dismiss)</Text>
        </TouchableOpacity>
      )}

      {/* Join Room modal */}
      <Modal visible={showJoin} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Join a Room</Text>
            <TextInput
              style={styles.input}
              value={joinCode}
              onChangeText={t => setJoinCode(t.toUpperCase())}
              placeholder="Room code (e.g. GRCE)"
              placeholderTextColor="#555"
              maxLength={4}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleJoin}>
              <Text style={styles.primaryBtnText}>Join</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowJoin(false)} style={{ marginTop: 12 }}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const GOLD = '#D4AF37';
const DARK = '#0D0D1E';
const CARD = '#16163A';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
    paddingHorizontal: 28,
    justifyContent: 'center',
  },
  centered: {
    flex: 1,
    backgroundColor: DARK,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#aaa',
    marginTop: 12,
    fontSize: 16,
  },
  titleBlock: {
    alignItems: 'center',
    marginBottom: 40,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  title: {
    fontSize: 48,
    fontWeight: '800',
    color: GOLD,
    letterSpacing: 2,
  },
  titleSub: {
    fontSize: 28,
    fontWeight: '600',
    color: '#fff',
    letterSpacing: 1,
  },
  subtitle: {
    color: '#888',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 20,
  },
  inputBlock: {
    marginBottom: 20,
  },
  label: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 6,
  },
  input: {
    backgroundColor: CARD,
    color: '#fff',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2a2a55',
  },
  primaryBtn: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#000',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 1,
  },
  secondaryBtn: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: GOLD,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  secondaryBtnText: {
    color: GOLD,
    fontSize: 17,
    fontWeight: '700',
  },
  errorText: {
    color: '#e87373',
    textAlign: 'center',
    marginTop: 16,
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 28,
  },
  modalBox: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: GOLD,
  },
  modalTitle: {
    color: GOLD,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
  },
  cancelText: {
    color: '#888',
    textAlign: 'center',
    fontSize: 15,
  },
});
