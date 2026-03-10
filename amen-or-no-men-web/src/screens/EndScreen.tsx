import type { GameState } from '../lib/useGame';

export default function EndScreen({ game }: { game: GameState }) {
  return (
    <div className="screen end-screen">
      <div className="end-emoji">🏆</div>
      <p className="end-title">Joc Terminat!</p>
      <p className="end-sub">
        Mulțumim că ai jucat Amen sau Nu.<br />
        Fie ca credința ta să fie mai puternică după aceasta.
      </p>
      <button className="btn-primary" style={{ maxWidth: 280 }} onClick={game.leaveRoom}>
        Înapoi la Start
      </button>
    </div>
  );
}
