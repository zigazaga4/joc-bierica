import type { GameState } from '../lib/useGame';

export default function LobbyScreen({ game }: { game: GameState }) {
  const copyCode = () => {
    navigator.clipboard.writeText(game.room!.code).catch(() => {});
  };

  const canStart = game.isHost && game.players.length >= 2;

  return (
    <div className="screen lobby-screen">
      <p className="lobby-title">Sala de Așteptare</p>

      <div className="room-code-box" onClick={copyCode} title="Apasă pentru a copia">
        <p className="room-code-label">COD CAMERĂ</p>
        <p className="room-code">{game.room?.code ?? '----'}</p>
        <p className="copy-hint">Apasă pentru a copia · Trimite prietenilor</p>
      </div>

      <div className="players-section">
        <h3>JUCĂTORI ({game.players.length})</h3>
        <div className="player-list">
          {game.players.map(p => (
            <div key={p.identity.toHexString()} className="player-item">
              <div className="player-dot" />
              <span className="player-name">{p.name}</span>
              {p.isHost && <span className="host-badge">GAZDĂ</span>}
            </div>
          ))}
        </div>
      </div>

      {game.isHost ? (
        <>
          {!canStart && (
            <p className="waiting-text">Ai nevoie de cel puțin 2 jucători pentru a începe</p>
          )}
          <button
            className="btn-primary"
            onClick={game.startGame}
            disabled={!canStart}
            style={{ opacity: canStart ? 1 : 0.4, marginTop: 'auto' }}
          >
            Începe Jocul
          </button>
        </>
      ) : (
        <p className="waiting-text" style={{ marginTop: 'auto' }}>
          Așteptând ca gazda să înceapă…
        </p>
      )}
    </div>
  );
}
