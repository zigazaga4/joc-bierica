import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { GameState } from '../lib/useGame';

type Props = {
  game: GameState;
};

export default function GameScreen({ game }: Props) {
  const { cards, room, players, votes, isHost, myIdentity } = game;
  if (!room) return null;

  const cardIndex = room.currentCardIndex;
  const card = cards.find(c => c.id === cardIndex) ?? null;
  const isLastCard = cardIndex >= cards.length - 1;

  // Votes only for this card
  const currentVotes = votes.filter(v => v.cardIndex === cardIndex);
  const amenCount = currentVotes.filter(v => v.isAmen).length;
  const noMenCount = currentVotes.filter(v => !v.isAmen).length;
  const totalVoted = currentVotes.length;
  const totalPlayers = players.length;
  const allVoted = totalVoted >= totalPlayers && totalPlayers > 0;

  const myVote = useMemo(() => {
    if (!myIdentity) return null;
    return currentVotes.find(v => v.playerIdentity.toHexString() === myIdentity.toHexString()) ?? null;
  }, [currentVotes, myIdentity]);

  const hasVoted = myVote !== null;

  // Progress bar
  const amenPct = totalVoted > 0 ? amenCount / totalVoted : 0;
  const noMenPct = totalVoted > 0 ? noMenCount / totalVoted : 0;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top bar */}
      <View style={styles.topBar}>
        <Text style={styles.cardCounter}>
          Card {cardIndex + 1} / {cards.length}
        </Text>
        <Text style={styles.voteCounter}>
          {totalVoted}/{totalPlayers} voted
        </Text>
      </View>

      {/* Question card */}
      <View style={styles.card}>
        {card ? (
          <>
            <Text style={styles.question}>{card.question}</Text>
            {card.context ? (
              <Text style={styles.context}>{card.context}</Text>
            ) : null}
          </>
        ) : (
          <Text style={styles.question}>Loading card…</Text>
        )}
      </View>

      {/* Vote buttons */}
      {!hasVoted ? (
        <View style={styles.voteRow}>
          <TouchableOpacity
            style={[styles.voteBtn, styles.amenBtn]}
            onPress={() => game.submitVote(true)}
          >
            <Text style={styles.voteBtnEmoji}>🙏</Text>
            <Text style={styles.voteBtnText}>AMEN</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.voteBtn, styles.noMenBtn]}
            onPress={() => game.submitVote(false)}
          >
            <Text style={styles.voteBtnEmoji}>✋</Text>
            <Text style={styles.voteBtnText}>NO MEN</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.votedBox}>
          <Text style={styles.votedText}>
            You voted: {myVote?.isAmen ? '🙏 AMEN' : '✋ NO MEN'}
          </Text>
          <Text style={styles.waitingVotes}>
            {allVoted ? 'All votes in!' : `Waiting for ${totalPlayers - totalVoted} more…`}
          </Text>
        </View>
      )}

      {/* Results */}
      {(allVoted || (isHost && hasVoted)) && totalVoted > 0 && (
        <View style={styles.resultsBox}>
          <Text style={styles.resultsTitle}>RESULTS</Text>

          <View style={styles.barRow}>
            <Text style={styles.barLabel}>🙏 AMEN</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, styles.amenFill, { flex: amenPct }]} />
              <View style={[styles.barEmpty, { flex: 1 - amenPct }]} />
            </View>
            <Text style={styles.barCount}>{amenCount}</Text>
          </View>

          <View style={styles.barRow}>
            <Text style={styles.barLabel}>✋ NO</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, styles.noMenFill, { flex: noMenPct }]} />
              <View style={[styles.barEmpty, { flex: 1 - noMenPct }]} />
            </View>
            <Text style={styles.barCount}>{noMenCount}</Text>
          </View>

          {/* Player vote list */}
          <View style={styles.playerVoteList}>
            {players.map(p => {
              const v = currentVotes.find(
                vv => vv.playerIdentity.toHexString() === p.identity.toHexString()
              );
              return (
                <Text key={p.identity.toHexString()} style={styles.playerVoteRow}>
                  {v ? (v.isAmen ? '🙏' : '✋') : '⏳'} {p.name}
                </Text>
              );
            })}
          </View>
        </View>
      )}

      {/* Host controls */}
      {isHost && allVoted && (
        <View style={styles.hostControls}>
          {!isLastCard ? (
            <TouchableOpacity style={styles.nextBtn} onPress={game.nextCard}>
              <Text style={styles.nextBtnText}>Next Card →</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.endBtn} onPress={game.endGame}>
            <Text style={styles.endBtnText}>End Game</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const GOLD = '#D4AF37';
const DARK = '#0D0D1E';
const CARD = '#16163A';

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: DARK,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  cardCounter: {
    color: '#888',
    fontSize: 13,
  },
  voteCounter: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    backgroundColor: CARD,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2a2a55',
    padding: 28,
    marginBottom: 24,
    minHeight: 160,
    justifyContent: 'center',
  },
  question: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 32,
    textAlign: 'center',
  },
  context: {
    color: '#888',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  voteRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  voteBtn: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amenBtn: {
    backgroundColor: '#1a4a2e',
    borderWidth: 2,
    borderColor: '#2d8c52',
  },
  noMenBtn: {
    backgroundColor: '#4a1a1a',
    borderWidth: 2,
    borderColor: '#8c2d2d',
  },
  voteBtnEmoji: {
    fontSize: 32,
    marginBottom: 6,
  },
  voteBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  votedBox: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  votedText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 6,
  },
  waitingVotes: {
    color: '#888',
    fontSize: 14,
  },
  resultsBox: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: GOLD,
  },
  resultsTitle: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 3,
    textAlign: 'center',
    marginBottom: 16,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  barLabel: {
    color: '#fff',
    fontSize: 13,
    width: 60,
  },
  barTrack: {
    flex: 1,
    height: 14,
    backgroundColor: '#0a0a1a',
    borderRadius: 7,
    flexDirection: 'row',
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  barFill: {
    borderRadius: 7,
  },
  barEmpty: {},
  amenFill: {
    backgroundColor: '#2d8c52',
  },
  noMenFill: {
    backgroundColor: '#8c2d2d',
  },
  barCount: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    width: 24,
    textAlign: 'right',
  },
  playerVoteList: {
    marginTop: 12,
    gap: 6,
  },
  playerVoteRow: {
    color: '#ccc',
    fontSize: 14,
  },
  hostControls: {
    gap: 10,
  },
  nextBtn: {
    backgroundColor: GOLD,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  nextBtnText: {
    color: '#000',
    fontSize: 17,
    fontWeight: '800',
  },
  endBtn: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e87373',
    paddingVertical: 14,
    alignItems: 'center',
  },
  endBtnText: {
    color: '#e87373',
    fontSize: 15,
    fontWeight: '600',
  },
});
