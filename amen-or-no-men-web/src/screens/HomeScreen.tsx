import { useState } from 'react';
import type { GameState } from '../lib/useGame';

export default function HomeScreen({ game }: { game: GameState }) {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [showJoin, setShowJoin] = useState(false);

  const handleCreate = () => {
    if (!name.trim()) { alert('Introdu mai întâi numele tău.'); return; }
    game.createRoom(name.trim());
  };

  const handleJoin = () => {
    if (!name.trim()) { alert('Introdu mai întâi numele tău.'); return; }
    if (joinCode.trim().length !== 4) { alert('Codul camerei trebuie să aibă 4 litere.'); return; }
    game.joinRoom(joinCode.trim(), name.trim());
    setShowJoin(false);
  };

  if (game.connecting) {
    return (
      <div className="screen centered">
        <div className="spinner" />
        <p style={{ color: '#aaa' }}>Se conectează…</p>
      </div>
    );
  }

  return (
    <div className="screen home-screen">
      <div className="title-block">
        <div className="title-emoji">✝️</div>
        <div className="title-main">Amen</div>
        <div className="title-sub">sau Nu</div>
        <p className="subtitle">O întrebare. Fiecare voce. Lasă biserica să decidă.</p>
      </div>

      <div className="input-block">
        <label className="field-label">NUMELE TĂU</label>
        <input
          className="field-input"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Introdu numele tău"
          maxLength={20}
        />
      </div>

      <button className="btn-primary" onClick={handleCreate}>Creează Cameră</button>
      <button className="btn-outline" onClick={() => setShowJoin(true)}>Intră în Cameră</button>

      {game.connectionError && (
        <p className="error-text" onClick={game.clearError}>
          ⚠️ {game.connectionError} (apasă pentru a închide)
        </p>
      )}

      {showJoin && (
        <div className="modal-overlay" onClick={() => setShowJoin(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <p className="modal-title">Intră într-o Cameră</p>
            <input
              className="field-input"
              value={joinCode}
              onChange={e => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Cod cameră (ex: GRCE)"
              maxLength={4}
            />
            <button className="btn-primary" onClick={handleJoin}>Intră</button>
            <button className="btn-cancel" onClick={() => setShowJoin(false)}>Anulează</button>
          </div>
        </div>
      )}
    </div>
  );
}
