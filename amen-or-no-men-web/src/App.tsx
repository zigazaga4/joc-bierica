import { useGame } from './lib/useGame';
import HomeScreen  from './screens/HomeScreen';
import LobbyScreen from './screens/LobbyScreen';
import GameScreen  from './screens/GameScreen';
import EndScreen   from './screens/EndScreen';

export default function App() {
  const game = useGame();

  let screen: React.ReactElement;
  switch (game.screen) {
    case 'lobby': screen = <LobbyScreen game={game} />; break;
    case 'game':  screen = <GameScreen  game={game} />; break;
    case 'end':   screen = <EndScreen   game={game} />; break;
    default:      screen = <HomeScreen  game={game} />; break;
  }

  return (
    <>
      {screen}
      {game.isReconnecting && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', zIndex: 9999, gap: 16,
        }}>
          <div className="spinner" />
          <p style={{ color: '#fff', fontWeight: 600, fontSize: 18 }}>Reconectare…</p>
          <p style={{ color: '#aaa', fontSize: 14 }}>Jocul continuă, nu îți face griji</p>
        </div>
      )}
    </>
  );
}
