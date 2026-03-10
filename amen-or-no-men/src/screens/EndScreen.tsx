import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { GameState } from '../lib/useGame';

type Props = {
  game: GameState;
};

export default function EndScreen({ game }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>✝️</Text>
      <Text style={styles.title}>Game Over</Text>
      <Text style={styles.subtitle}>
        Thanks for playing Amen or No Men!{'\n'}
        Good discussions. Good community. Good God.
      </Text>

      <TouchableOpacity style={styles.btn} onPress={game.leaveRoom}>
        <Text style={styles.btnText}>Back to Home</Text>
      </TouchableOpacity>
    </View>
  );
}

const GOLD = '#D4AF37';
const DARK = '#0D0D1E';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  title: {
    color: GOLD,
    fontSize: 38,
    fontWeight: '800',
    marginBottom: 16,
  },
  subtitle: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 48,
  },
  btn: {
    backgroundColor: GOLD,
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  btnText: {
    color: '#000',
    fontSize: 17,
    fontWeight: '800',
  },
});
