import type { GameState } from '../lib/useGame';
import type { Identity } from 'spacetimedb';

function idStr(id: Identity | null | undefined) {
  return id?.toHexString() ?? '';
}

export default function GameScreen({ game }: { game: GameState }) {
  const currentIndex  = game.room!.currentCardIndex;
  const cardOrder     = game.room!.cardOrder;
  const currentCardId = cardOrder[currentIndex] ?? 0;
  const card          = game.cards.find(c => c.id === currentCardId);
  const revealing     = game.room!.revealing; // server-driven — true for ALL clients at once

  // Only count votes for the current card — resets each new card automatically
  const currentVotes = game.votes.filter(v => v.cardIndex === currentIndex);
  const myVote = currentVotes.find(v => idStr(v.playerIdentity) === idStr(game.myIdentity));

  const amenVotes  = currentVotes.filter(v => v.isAmen).length;
  const nomenVotes = currentVotes.filter(v => !v.isAmen).length;
  const total      = currentVotes.length || 1;
  const amenPct    = Math.round((amenVotes / total) * 100);
  const nomenPct   = Math.round((nomenVotes / total) * 100);

  const allVoted = currentVotes.length >= game.players.length && game.players.length > 0;

  return (
    <div className="screen game-screen">
      <div className="game-header">
        <span style={{ color: '#D4AF37', fontWeight: 700 }}>✝️ Amen sau Nu</span>
        <span className="game-counter">Carte {currentIndex + 1} / {cardOrder.length}</span>
      </div>

      <div className="question-card">
        <p className="question-label">ÎNTREBAREA</p>
        <p className="question-text">{card?.question ?? '…'}</p>
      </div>

      <div className="vote-buttons">
        <button
          className={`vote-btn amen ${myVote ? 'voted' : ''}`}
          onClick={() => game.submitVote(true)}
          disabled={!!myVote}
        >
          🙏 Amen
        </button>
        <button
          className={`vote-btn nomen ${myVote ? 'voted' : ''}`}
          onClick={() => game.submitVote(false)}
          disabled={!!myVote}
        >
          ✋ Nu Men
        </button>
      </div>

      {/* Who has voted — checkmark only, NOT what they voted */}
      <div className="voting-status">
        <h3>
          VOTURI PRIMITE
          <span style={{ color: allVoted ? '#D4AF37' : '#888', marginLeft: 8 }}>
            {currentVotes.length} / {game.players.length}
          </span>
        </h3>
        <div className="voting-status-list">
          {game.players.map(p => {
            const hasVoted = currentVotes.some(v => idStr(v.playerIdentity) === idStr(p.identity));
            return (
              <div key={idStr(p.identity)} className="voting-status-row">
                <span className="voting-status-name">{p.name}</span>
                <span className={`voting-status-indicator ${hasVoted ? 'done' : 'waiting'}`}>
                  {hasVoted ? '✓' : '…'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {game.isHost && (
        <div className="host-controls">
          <button
            className="btn-next"
            onClick={game.revealVotes}
            style={{ opacity: allVoted ? 1 : 0.65 }}
          >
            Dezvăluie Voturile →
          </button>
          <button className="btn-end" onClick={game.endGame}>Încheie Jocul</button>
        </div>
      )}

      {/* ── Reveal modal — shown for ALL players when room.revealing is true ── */}
      {revealing && (
        <div className="modal-overlay">
          <div className="modal-box reveal-box">
            <p className="modal-title">Rezultatele Rundei</p>
            <p className="reveal-question">{card?.question}</p>

            <div className="reveal-tally">
              <div className="reveal-tally-item amen">
                <span className="reveal-tally-count">{amenVotes}</span>
                <span className="reveal-tally-label">🙏 Amen</span>
              </div>
              <div className="reveal-tally-item nomen">
                <span className="reveal-tally-count">{nomenVotes}</span>
                <span className="reveal-tally-label">✋ Nu Men</span>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div className="result-row">
                <div className="result-label"><span>🙏 Amen</span><span>{amenPct}%</span></div>
                <div className="result-bg"><div className="result-fill" style={{ width: `${amenPct}%` }} /></div>
              </div>
              <div className="result-row">
                <div className="result-label"><span>✋ Nu Men</span><span>{nomenPct}%</span></div>
                <div className="result-bg"><div className="result-fill nomen" style={{ width: `${nomenPct}%` }} /></div>
              </div>
            </div>

            <div className="reveal-player-list">
              {game.players.map(p => {
                const vote = currentVotes.find(v => idStr(v.playerIdentity) === idStr(p.identity));
                return (
                  <div key={idStr(p.identity)} className="reveal-player-row">
                    <span className="reveal-player-name">{p.name}</span>
                    <span className={`reveal-vote-chip ${vote ? (vote.isAmen ? 'amen' : 'nomen') : 'novote'}`}>
                      {vote ? (vote.isAmen ? '🙏 Amen' : '✋ Nu Men') : '— fără vot'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Only the host can advance — other players see a waiting message */}
            {game.isHost ? (
              <button className="btn-primary" onClick={game.nextCard} style={{ marginTop: 8 }}>
                Următoarea Carte →
              </button>
            ) : (
              <p style={{ color: '#555', textAlign: 'center', marginTop: 16, fontSize: 14 }}>
                Așteptând gazda…
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
