import { useState, useEffect, useCallback, useRef } from 'react';
import {
  createEmptyGrid, isSolid, applyGravity, resolveChains,
  getRandomPair, getGhostY
} from '../utils/gameLogic';
import {
  ROWS, COLS, PuyoColor, GridData, SPAWN_X, SPAWN_Y,
  BASE_SCORE, LEVEL_SCORE_THRESHOLD, BASE_DROP_SPEED,
  DROP_SPEED_PER_LEVEL, MIN_DROP_SPEED
} from '../constants/gameConfig';

export type GameState = 'PLAYING' | 'CHAIN_ANIMATION' | 'GAME_OVER';

export type ActivePiece = {
  x: number;
  y: number;
  rotation: number; // 0: 上, 1: 右, 2: 下, 3: 左
  colorAxis: PuyoColor;
  colorSub: PuyoColor;
};

const HIGH_SCORE_KEY = 'puyo_high_score';

function loadHighScore(): number {
  if (typeof window === 'undefined') return 0;
  return Number(localStorage.getItem(HIGH_SCORE_KEY) ?? 0);
}

function saveHighScore(score: number) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(HIGH_SCORE_KEY, String(score));
}

export function usePuyoGame() {
  const [grid, setGrid] = useState<GridData>(createEmptyGrid());
  const [activePiece, setActivePiece] = useState<ActivePiece | null>(null);
  const [nextPair, setNextPair] = useState<[PuyoColor, PuyoColor]>(getRandomPair());
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [poppingCells, setPoppingCells] = useState<{ x: number; y: number }[]>([]);
  const [highScore, setHighScore] = useState(0);
  const [lastScoreDelta, setLastScoreDelta] = useState<{ value: number; id: number } | null>(null);

  // スコアからレベルを算出
  const level = Math.floor(score / LEVEL_SCORE_THRESHOLD) + 1;

  const dropCounterRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const scoreRef = useRef(score);
  scoreRef.current = score;

  // 初回マウント時にハイスコアを読み込む
  useEffect(() => {
    setHighScore(loadHighScore());
  }, []);

  // 回転状態からサブぷよの座標を計算
  const getSubCoords = useCallback((x: number, y: number, rotation: number) => {
    switch (rotation % 4) {
      case 0: return { x, y: y - 1 };
      case 1: return { x: x + 1, y };
      case 2: return { x, y: y + 1 };
      case 3: return { x: x - 1, y };
      default: return { x, y: y - 1 };
    }
  }, []);

  // ゴーストピースのY座標
  const ghostY = activePiece
    ? getGhostY(grid, activePiece.x, activePiece.y, activePiece.rotation, getSubCoords)
    : null;

  // 新しいピースのスポーン
  const spawnPiece = useCallback(() => {
    const newPair = nextPair;
    setNextPair(getRandomPair());
    const newActive: ActivePiece = {
      x: SPAWN_X,
      y: SPAWN_Y + 1,
      rotation: 0,
      colorAxis: newPair[0],
      colorSub: newPair[1],
    };

    // ゲームオーバー判定
    const sub = { x: newActive.x, y: newActive.y - 1 }; // rotation=0のサブ
    if (isSolid(grid, newActive.x, newActive.y) || isSolid(grid, sub.x, sub.y)) {
      setGameState('GAME_OVER');
      setActivePiece(null);
      // ハイスコア更新
      const current = scoreRef.current;
      if (current > loadHighScore()) {
        saveHighScore(current);
        setHighScore(current);
      }
      return;
    }
    setActivePiece(newActive);
  }, [grid, nextPair]);

  useEffect(() => {
    if (gameState === 'PLAYING' && !activePiece) {
      spawnPiece();
    }
  }, [gameState, activePiece, spawnPiece]);

  // ピースの固定とチェイン（連鎖）フェーズへの移行
  const lockPiece = useCallback((p: ActivePiece) => {
    const newGrid = grid.map(row => [...row]);
    if (p.y >= 0) newGrid[p.y][p.x] = p.colorAxis;
    const sub = getSubCoords(p.x, p.y, p.rotation);
    if (sub.y >= 0 && sub.y < ROWS && sub.x >= 0 && sub.x < COLS) {
      newGrid[sub.y][sub.x] = p.colorSub;
    }
    setGrid(newGrid);
    setActivePiece(null);
    setGameState('CHAIN_ANIMATION');
  }, [grid, getSubCoords]);

  // 重力と連鎖解決のステートマシン
  useEffect(() => {
    if (gameState !== 'CHAIN_ANIMATION') return;

    let timeout: NodeJS.Timeout;

    const processStep = () => {
      const { newGrid, hasDropped } = applyGravity(grid);
      if (hasDropped) {
        setGrid(newGrid);
        timeout = setTimeout(processStep, 200);
        return;
      }

      const { newGrid: resolvedGrid, poppedCount, poppedCells } = resolveChains(newGrid);
      if (poppedCount > 0) {
        setPoppingCells(poppedCells);
        timeout = setTimeout(() => {
          const delta = poppedCount * BASE_SCORE * (combo + 1);
          setScore(s => s + delta);
          setLastScoreDelta({ value: delta, id: Date.now() });
          setCombo(c => c + 1);
          setPoppingCells([]);
          setGrid(resolvedGrid);
          timeout = setTimeout(processStep, 50);
        }, 400);
      } else {
        setCombo(0);
        setGameState('PLAYING');
      }
    };

    timeout = setTimeout(processStep, 50);
    return () => clearTimeout(timeout);
  }, [gameState, grid, combo]);

  const move = useCallback((dx: number) => {
    if (gameState !== 'PLAYING' || !activePiece) return;
    const newX = activePiece.x + dx;
    const sub = getSubCoords(newX, activePiece.y, activePiece.rotation);
    if (!isSolid(grid, newX, activePiece.y) && !isSolid(grid, sub.x, sub.y)) {
      setActivePiece({ ...activePiece, x: newX });
    }
  }, [activePiece, gameState, grid, getSubCoords]);

  const drop = useCallback(() => {
    if (gameState !== 'PLAYING' || !activePiece) return;
    const newY = activePiece.y + 1;
    const sub = getSubCoords(activePiece.x, newY, activePiece.rotation);
    if (isSolid(grid, activePiece.x, newY) || isSolid(grid, sub.x, sub.y)) {
      lockPiece(activePiece);
    } else {
      setActivePiece({ ...activePiece, y: newY });
    }
  }, [activePiece, gameState, grid, getSubCoords, lockPiece]);

  const hardDrop = useCallback(() => {
    if (gameState !== 'PLAYING' || !activePiece || ghostY === null) return;
    lockPiece({ ...activePiece, y: ghostY });
  }, [activePiece, gameState, ghostY, lockPiece]);

  const rotate = useCallback((direction: 1 | -1) => {
    if (gameState !== 'PLAYING' || !activePiece) return;
    let newRot = (activePiece.rotation + direction) % 4;
    if (newRot < 0) newRot += 4;

    const sub = getSubCoords(activePiece.x, activePiece.y, newRot);
    if (!isSolid(grid, sub.x, sub.y)) {
      setActivePiece({ ...activePiece, rotation: newRot });
    } else {
      // 壁キック: 左右の壁に当たった場合は軸をずらす
      if (sub.x < 0 && !isSolid(grid, activePiece.x + 1, activePiece.y)) {
        setActivePiece({ ...activePiece, x: activePiece.x + 1, rotation: newRot });
      } else if (sub.x >= COLS && !isSolid(grid, activePiece.x - 1, activePiece.y)) {
        setActivePiece({ ...activePiece, x: activePiece.x - 1, rotation: newRot });
      }
    }
  }, [activePiece, gameState, grid, getSubCoords]);

  // requestAnimationFrame による自然落下ループ
  const updateGameArea = useCallback((time: number) => {
    if (!lastTimeRef.current) lastTimeRef.current = time;
    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;

    if (gameState === 'PLAYING' && activePiece) {
      const lv = Math.floor(scoreRef.current / LEVEL_SCORE_THRESHOLD) + 1;
      const dropSpeed = Math.max(MIN_DROP_SPEED, BASE_DROP_SPEED - (lv - 1) * DROP_SPEED_PER_LEVEL);
      dropCounterRef.current += deltaTime;
      if (dropCounterRef.current > dropSpeed) {
        drop();
        dropCounterRef.current = 0;
      }
    }

    if (gameState === 'PLAYING') {
      window.requestAnimationFrame(updateGameArea);
    }
  }, [gameState, activePiece, drop]);

  useEffect(() => {
    if (gameState === 'PLAYING') {
      lastTimeRef.current = 0;
      const rAF = window.requestAnimationFrame(updateGameArea);
      return () => window.cancelAnimationFrame(rAF);
    }
  }, [gameState, updateGameArea]);

  // キーボードイベント
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowLeft':  e.preventDefault(); move(-1); break;
        case 'ArrowRight': e.preventDefault(); move(1);  break;
        case 'ArrowDown':  e.preventDefault(); drop();   break;
        case 'ArrowUp':
        case ' ':          e.preventDefault(); hardDrop(); break;
        case 'z': case 'Z': rotate(-1); break;
        case 'x': case 'X': rotate(1);  break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move, drop, hardDrop, rotate]);

  const resetGame = useCallback(() => {
    setGrid(createEmptyGrid());
    setActivePiece(null);
    setScore(0);
    setCombo(0);
    setPoppingCells([]);
    setLastScoreDelta(null);
    setNextPair(getRandomPair());
    setGameState('PLAYING');
  }, []);

  return {
    grid, activePiece, nextPair, score, combo, level,
    highScore, gameState, poppingCells, ghostY,
    lastScoreDelta, resetGame, getSubCoords, move, drop, hardDrop, rotate
  };
}
