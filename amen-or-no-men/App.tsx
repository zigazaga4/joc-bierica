import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { useGame } from './src/lib/useGame';
import HomeScreen from './src/screens/HomeScreen';
import LobbyScreen from './src/screens/LobbyScreen';
import GameScreen from './src/screens/GameScreen';
import EndScreen from './src/screens/EndScreen';

export default function App() {
  const game = useGame();

  const renderScreen = () => {
    switch (game.screen) {
      case 'lobby': return <LobbyScreen game={game} />;
      case 'game':  return <GameScreen game={game} />;
      case 'end':   return <EndScreen game={game} />;
      default:      return <HomeScreen game={game} />;
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      {renderScreen()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0D0D1E',
  },
});
