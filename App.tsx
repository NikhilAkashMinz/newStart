import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  Dimensions,
  Animated,
  Easing
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const GRAVITY = 0.6;
const JUMP_FORCE = -10;
const PIPE_WIDTH = 60;
const PIPE_GAP = 180;
const BIRD_SIZE = 40;
const PIPE_SPEED = 3;

interface Pipe {
  x: number;
  topHeight: number;
  passed: boolean;
}

export default function App() {
  const [gameState, setGameState] = useState<'start' | 'playing' | 'end'>('start');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  
  // Bird position and animation
  const birdY = useRef(new Animated.Value(SCREEN_HEIGHT / 2)).current;
  const birdVelocity = useRef(0);
  const birdPosition = useRef(SCREEN_HEIGHT / 2);
  
  // Game loop and pipes
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const pipes = useRef<Pipe[]>([]);
  const [pipesDisplay, setPipesDisplay] = useState<Pipe[]>([]);
  
  // Animation for bird
  const birdRotation = useRef(new Animated.Value(0)).current;

  const resetGame = () => {
    birdPosition.current = SCREEN_HEIGHT / 2;
    birdVelocity.current = 0;
    birdY.setValue(SCREEN_HEIGHT / 2);
    pipes.current = [];
    setPipesDisplay([]);
    setScore(0);
  };

  const startGame = () => {
    resetGame();
    setGameState('playing');
  };

  const jump = () => {
    if (gameState !== 'playing') return;
    birdVelocity.current = JUMP_FORCE;
    
    // Animate bird rotation
    Animated.sequence([
      Animated.timing(birdRotation, {
        toValue: -0.5,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(birdRotation, {
        toValue: 0.3,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  useEffect(() => {
    if (gameState !== 'playing') {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
      return;
    }

    // Spawn initial pipes
    spawnPipe(SCREEN_WIDTH);
    spawnPipe(SCREEN_WIDTH + 300);
    spawnPipe(SCREEN_WIDTH + 600);

    gameLoopRef.current = setInterval(() => {
      // Apply gravity
      birdVelocity.current += GRAVITY;
      birdPosition.current += birdVelocity.current;
      
      // Update bird position
      birdY.setValue(birdPosition.current);

      // Rotate bird based on velocity
      const rotation = Math.min(Math.max(birdVelocity.current * 0.1, -0.5), 0.8);
      birdRotation.setValue(rotation);

      // Check if bird hit ground or ceiling
      if (birdPosition.current > SCREEN_HEIGHT - 50 || birdPosition.current < 0) {
        gameOver();
        return;
      }

      // Move pipes
      pipes.current = pipes.current.map(pipe => ({
        ...pipe,
        x: pipe.x - PIPE_SPEED,
      }));

      // Remove off-screen pipes
      pipes.current = pipes.current.filter(pipe => pipe.x > -PIPE_WIDTH);

      // Spawn new pipes
      const lastPipe = pipes.current[pipes.current.length - 1];
      if (lastPipe && lastPipe.x < SCREEN_WIDTH - 250) {
        spawnPipe(SCREEN_WIDTH + 50);
      }

      // Check collisions
      const birdLeft = 60;
      const birdRight = 60 + BIRD_SIZE;
      const birdTop = birdPosition.current;
      const birdBottom = birdPosition.current + BIRD_SIZE;

      for (const pipe of pipes.current) {
        const pipeLeft = pipe.x;
        const pipeRight = pipe.x + PIPE_WIDTH;
        
        // Check if bird is within pipe horizontal area
        if (birdRight > pipeLeft && birdLeft < pipeRight) {
          // Check if bird hit top pipe or bottom pipe
          if (birdTop < pipe.topHeight || birdBottom > pipe.topHeight + PIPE_GAP) {
            gameOver();
            return;
          }
        }

        // Score when passing pipe
        if (!pipe.passed && birdLeft > pipeRight) {
          pipe.passed = true;
          setScore(prev => prev + 1);
        }
      }

      // Force re-render
      setPipesDisplay([...pipes.current]);
    }, 16);

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [gameState]);

  const spawnPipe = (x: number) => {
    const minHeight = 80;
    const maxHeight = SCREEN_HEIGHT - PIPE_GAP - 150;
    const topHeight = minHeight + Math.random() * (maxHeight - minHeight);
    
    pipes.current.push({
      x,
      topHeight,
      passed: false,
    });
  };

  const gameOver = () => {
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
    }
    setGameState('end');
    if (score > highScore) {
      setHighScore(score);
    }
  };

  const birdInterpolate = birdRotation.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-30deg', '30deg'],
  });

  // Start Screen
  if (gameState === 'start') {
    return (
      <View style={styles.container}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>🐦 Flappy Bird</Text>
          <Text style={styles.subtitle}>Tap to flap your wings!</Text>
        </View>

        <View style={styles.menuContainer}>
          <Text style={styles.instructions}>
            Tap the screen to make the bird jump
          </Text>
          <Text style={styles.instructions}>
            Avoid the pipes and get as far as you can!
          </Text>
          
          {highScore > 0 && (
            <View style={styles.highScoreContainer}>
              <Text style={styles.highScoreText}>🏆 Best Score: {highScore}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.playButton} onPress={startGame}>
            <Text style={styles.playButtonText}>▶️ Start Game</Text>
          </TouchableOpacity>
        </View>
        
        <StatusBar style="dark" />
      </View>
    );
  }

  // Game Over Screen
  if (gameState === 'end') {
    return (
      <View style={styles.container}>
        <View style={styles.titleContainer}>
          <Text style={styles.gameOverTitle}>💥 Game Over!</Text>
        </View>

        <View style={styles.menuContainer}>
          <View style={styles.scoreDisplay}>
            <Text style={styles.finalScoreLabel}>Score</Text>
            <Text style={styles.finalScore}>{score}</Text>
          </View>

          {score >= highScore && score > 0 && (
            <Text style={styles.newHighScore}>🎉 New Best Score! 🎉</Text>
          )}

          <TouchableOpacity style={styles.playButton} onPress={startGame}>
            <Text style={styles.playButtonText}>🔄 Try Again</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuButton} 
            onPress={() => setGameState('start')}
          >
            <Text style={styles.menuButtonText}>🏠 Main Menu</Text>
          </TouchableOpacity>
        </View>

        <StatusBar style="dark" />
      </View>
    );
  }

  // Game Screen
  return (
    <TouchableOpacity 
      style={styles.gameContainer} 
      onPress={jump}
      activeOpacity={1}
    >
      {/* Background */}
      <View style={styles.sky}>
        {/* Clouds */}
        <View style={[styles.cloud, { left: 50, top: 100 }]} />
        <View style={[styles.cloud, { left: 250, top: 60 }]} />
        <View style={[styles.cloud, { left: 450, top: 120 }]} />
      </View>

      {/* Pipes */}
      {pipesDisplay.map((pipe, index) => (
        <View key={index} style={[styles.pipeContainer, { left: pipe.x }]}>
          {/* Top Pipe */}
          <View style={[styles.pipe, styles.topPipe, { height: pipe.topHeight }]} />
          {/* Bottom Pipe */}
          <View 
            style={[
              styles.pipe, 
              styles.bottomPipe, 
              { 
                height: SCREEN_HEIGHT - pipe.topHeight - PIPE_GAP,
                top: pipe.topHeight + PIPE_GAP,
              }
            ]} 
          />
        </View>
      ))}

      {/* Ground */}
      <View style={styles.ground}>
        <View style={styles.groundPattern} />
      </View>

      {/* Bird */}
      <Animated.View
        style={[
          styles.bird,
          {
            top: birdPosition.current,
            transform: [
              { rotate: birdInterpolate },
            ],
          },
        ]}
      >
        <Text style={styles.birdEmoji}>🐦</Text>
      </Animated.View>

      {/* Score */}
      <View style={styles.scoreContainer}>
        <Text style={styles.gameScore}>{score}</Text>
      </View>

      {/* Tap hint */}
      <View style={styles.tapHint}>
        <Text style={styles.tapHintText}>Tap to jump!</Text>
      </View>

      <StatusBar style="dark" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#70c5ce',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameContainer: {
    flex: 1,
    backgroundColor: '#70c5ce',
  },
  sky: {
    flex: 1,
  },
  cloud: {
    position: 'absolute',
    width: 80,
    height: 40,
    backgroundColor: '#fff',
    borderRadius: 20,
    opacity: 0.8,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: '#333',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  subtitle: {
    fontSize: 20,
    color: '#fff',
    marginTop: 10,
    textShadowColor: '#333',
  },
  gameOverTitle: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: '#e74c3c',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  menuContainer: {
    alignItems: 'center',
    padding: 20,
  },
  instructions: {
    fontSize: 18,
    color: '#fff',
    marginVertical: 8,
    textShadowColor: '#333',
  },
  highScoreContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#f39c12',
    borderRadius: 10,
  },
  highScoreText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold',
  },
  playButton: {
    marginTop: 30,
    backgroundColor: '#f39c12',
    paddingVertical: 18,
    paddingHorizontal: 50,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  playButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  menuButton: {
    marginTop: 20,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 25,
  },
  menuButtonText: {
    fontSize: 18,
    color: '#fff',
  },
  bird: {
    position: 'absolute',
    left: 60,
    width: BIRD_SIZE,
    height: BIRD_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  birdEmoji: {
    fontSize: 40,
  },
  pipeContainer: {
    position: 'absolute',
    top: 0,
    width: PIPE_WIDTH,
    height: SCREEN_HEIGHT,
  },
  pipe: {
    position: 'absolute',
    width: PIPE_WIDTH,
    backgroundColor: '#2ecc71',
    borderWidth: 3,
    borderColor: '#27ae60',
  },
  topPipe: {
    top: 0,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  bottomPipe: {
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  ground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: '#8B4513',
    borderTopWidth: 4,
    borderTopColor: '#654321',
  },
  groundPattern: {
    flex: 1,
    backgroundColor: '#8B4513',
  },
  scoreContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  gameScore: {
    fontSize: 60,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: '#333',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  scoreDisplay: {
    alignItems: 'center',
    marginBottom: 20,
  },
  finalScoreLabel: {
    fontSize: 20,
    color: '#fff',
  },
  finalScore: {
    fontSize: 72,
    color: '#f39c12',
    fontWeight: 'bold',
  },
  newHighScore: {
    fontSize: 22,
    color: '#2ecc71',
    fontWeight: 'bold',
    marginBottom: 20,
  },
  tapHint: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  tapHintText: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.7)',
  },
});
