"use client";
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { usePuyoGame } from '../hooks/usePuyoGame';
import { PuyoBlock } from './PuyoBlock';
import { ROWS, COLS } from '../constants/gameConfig';
import { motion, AnimatePresence } from 'framer-motion';

/* =========================================================================
   定数
   ========================================================================= */
const BOARD_W = 300;
const BOARD_H = 600;

/* =========================================================================
   ユーティリティ: グリッド座標 → 絶対スタイル
   ========================================================================= */
function getCellStyle(x: number, y: number): React.CSSProperties {
  return {
    width:  `calc(100% / ${COLS})`,
    height: `calc(100% / ${ROWS - 1})`,
    left:   `calc((${x} / ${COLS}) * 100%)`,
    top:    `calc(((${y - 1}) / ${ROWS - 1}) * 100%)`,
    padding: '2px',
  };
}

/* =========================================================================
   スコアポップアップ
   ========================================================================= */
function ScorePopup({ value, id }: { value: number; id: number }) {
  return (
    <motion.div
      key={id}
      initial={{ opacity: 1, y: 0, scale: 1 }}
      animate={{ opacity: 0, y: -60, scale: 1.3 }}
      transition={{ duration: 1.1, ease: 'easeOut' }}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-40 text-2xl font-black text-yellow-300 drop-shadow-[0_0_10px_rgba(234,179,8,0.9)]"
    >
      +{value.toLocaleString()}
    </motion.div>
  );
}

/* =========================================================================
   チェーンエフェクト
   ========================================================================= */
const CHAIN_LABELS: Record<number, string> = {
  1: '1 CHAIN',
  2: '2 CHAIN!!',
  3: '3 CHAIN!!!',
  4: '4 CHAIN!!!!',
};
function getChainLabel(n: number) {
  return CHAIN_LABELS[n] ?? `${n} CHAIN!!!!!`;
}

const CHAIN_GRADIENT: Record<number, string> = {
  1: 'from-cyan-300 via-sky-400 to-indigo-500',
  2: 'from-fuchsia-300 via-pink-400 to-purple-500',
  3: 'from-orange-300 via-rose-400 to-fuchsia-500',
  4: 'from-yellow-300 via-orange-400 to-red-500',
};
function getChainGradient(n: number) {
  return CHAIN_GRADIENT[n] ?? 'from-yellow-300 via-orange-400 to-red-500';
}

/* =========================================================================
   タッチコントロールボタン
   ========================================================================= */
interface TouchBtnProps {
  label: React.ReactNode;
  onPress: () => void;
  className?: string;
}
function TouchBtn({ label, onPress, className = '' }: TouchBtnProps) {
  const handleTouch = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    onPress();
  }, [onPress]);

  return (
    <button
      onTouchStart={handleTouch}
      onClick={onPress}
      className={`
        select-none touch-none active:scale-90 transition-transform
        bg-slate-800/80 border border-slate-600/50 rounded-xl
        flex items-center justify-center font-bold text-slate-200
        shadow-[0_2px_8px_rgba(0,0,0,0.4)]
        ${className}
      `}
    >
      {label}
    </button>
  );
}

/* =========================================================================
   メインコンポーネント
   ========================================================================= */
export function GameBoard() {
  const {
    grid, activePiece, nextPair, score, combo, level,
    highScore, gameState, poppingCells, ghostY,
    lastScoreDelta, resetGame, getSubCoords,
    move, drop, hardDrop, rotate
  } = usePuyoGame();

  const prevScoreRef = useRef(score);
  const [scoreFlash, setScoreFlash] = useState(false);

  // スコア変化時にフラッシュアニメーション
  useEffect(() => {
    if (score !== prevScoreRef.current) {
      prevScoreRef.current = score;
      setScoreFlash(true);
      const t = setTimeout(() => setScoreFlash(false), 500);
      return () => clearTimeout(t);
    }
  }, [score]);

  const isPopping = (x: number, y: number) =>
    poppingCells.some(p => p.x === x && p.y === y);

  // ゴーストピースの座標を計算
  const ghostAxisY = (activePiece && ghostY !== null) ? ghostY : null;
  const ghostSub = (activePiece && ghostY !== null)
    ? getSubCoords(activePiece.x, ghostY!, activePiece.rotation)
    : null;

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-slate-950 overflow-hidden select-none">

      {/* ==============================
          アニメーション背景オーブ
          ============================== */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[10%] left-[5%] w-96 h-96 rounded-full bg-indigo-600/10 blur-3xl"
          style={{ animation: 'orb-drift-1 18s ease-in-out infinite' }} />
        <div className="absolute bottom-[15%] right-[5%] w-80 h-80 rounded-full bg-fuchsia-600/10 blur-3xl"
          style={{ animation: 'orb-drift-2 22s ease-in-out infinite' }} />
        <div className="absolute top-[50%] right-[20%] w-64 h-64 rounded-full bg-cyan-600/8 blur-3xl"
          style={{ animation: 'orb-drift-3 16s ease-in-out infinite' }} />
      </div>

      {/* ==============================
          タイトル
          ============================== */}
      <h1 className="relative z-10 mb-5 text-3xl font-black tracking-[0.25em] uppercase text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 via-pink-400 to-cyan-400 drop-shadow-[0_0_20px_rgba(217,70,239,0.6)]">
        Puyo Puyo
      </h1>

      {/* ==============================
          メインレイアウト
          ============================== */}
      <div className="relative z-10 flex flex-col md:flex-row items-start justify-center gap-5 w-full px-4">

        {/* ========== ゲームボードパネル ========== */}
        <div className="relative">
          <div className="relative bg-slate-900/70 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-3 board-pulse scanlines">
            {/* 内側のリング */}
            <div className="absolute inset-0 rounded-2xl ring-1 ring-white/8 pointer-events-none" />

            {/* グリッド */}
            <div
              className="relative bg-slate-950/90 rounded-xl overflow-hidden ring-1 ring-white/5"
              style={{
                width:  `${BOARD_W}px`,
                height: `${BOARD_H}px`,
                display: 'grid',
                gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                gridTemplateRows: `repeat(${ROWS - 1}, 1fr)`,
              }}
            >
              {/* 背景マス目 + 固定ぷよ */}
              {grid.map((row, y) => {
                if (y === 0) return null;
                return row.map((cell, x) => (
                  <div
                    key={`${x}-${y}`}
                    className="relative w-full h-full border border-white/[0.025] bg-white/[0.01]"
                  >
                    <div className="absolute inset-[2px]">
                      <PuyoBlock color={cell} isPopping={isPopping(x, y)} />
                    </div>
                  </div>
                ));
              })}

              {/* ゴーストピース（半透明の落下先表示） */}
              {activePiece && ghostAxisY !== null && ghostAxisY !== activePiece.y && (
                <>
                  {ghostAxisY > 0 && (
                    <div className="absolute z-8" style={getCellStyle(activePiece.x, ghostAxisY)}>
                      <PuyoBlock color={activePiece.colorAxis} isGhost />
                    </div>
                  )}
                  {ghostSub && ghostSub.y > 0 && (
                    <div className="absolute z-8" style={getCellStyle(ghostSub.x, ghostSub.y)}>
                      <PuyoBlock color={activePiece.colorSub} isGhost />
                    </div>
                  )}
                </>
              )}

              {/* 操作中のアクティブぷよ */}
              {activePiece && (
                <>
                  {activePiece.y > 0 && (
                    <div
                      className="absolute z-10 transition-all duration-[50ms]"
                      style={getCellStyle(activePiece.x, activePiece.y)}
                    >
                      <PuyoBlock color={activePiece.colorAxis} />
                    </div>
                  )}
                  {(() => {
                    const sub = getSubCoords(activePiece.x, activePiece.y, activePiece.rotation);
                    if (sub.y <= 0) return null;
                    return (
                      <div
                        className="absolute z-10 transition-all duration-[50ms]"
                        style={getCellStyle(sub.x, sub.y)}
                      >
                        <PuyoBlock color={activePiece.colorSub} />
                      </div>
                    );
                  })()}
                </>
              )}
            </div>

            {/* チェーンエフェクト */}
            <AnimatePresence>
              {combo > 0 && (
                <motion.div
                  key={combo}
                  initial={{ scale: 0.4, opacity: 0, y: 30 }}
                  animate={{ scale: 1.1, opacity: 1, y: 0 }}
                  exit={{ scale: 1.8, opacity: 0, filter: 'blur(12px)' }}
                  transition={{ duration: 0.35, ease: 'backOut' }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
                >
                  <span
                    className={`text-4xl font-black italic text-transparent bg-clip-text bg-gradient-to-br ${getChainGradient(combo)} drop-shadow-[0_0_25px_rgba(217,70,239,0.9)] chain-glow`}
                  >
                    {getChainLabel(combo)}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* スコアポップアップ */}
            <AnimatePresence>
              {lastScoreDelta && (
                <ScorePopup key={lastScoreDelta.id} value={lastScoreDelta.value} id={lastScoreDelta.id} />
              )}
            </AnimatePresence>

            {/* ゲームオーバー */}
            <AnimatePresence>
              {gameState === 'GAME_OVER' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 z-30 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center rounded-2xl p-6"
                >
                  <motion.h2
                    initial={{ scale: 0.5, y: -20 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
                    className="text-6xl font-black text-red-400 mb-2 tracking-widest text-center drop-shadow-[0_0_30px_rgba(239,68,68,0.8)]"
                  >
                    GAME<br />OVER
                  </motion.h2>
                  <p className="text-slate-400 text-sm mb-6 font-medium">
                    スコア: <span className="text-white font-bold">{score.toLocaleString()}</span>
                    {score >= highScore && score > 0 && (
                      <span className="ml-2 text-yellow-400 font-black">★ NEW BEST!</span>
                    )}
                  </p>
                  <motion.button
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={resetGame}
                    className="px-10 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-black rounded-full text-lg shadow-[0_0_25px_rgba(99,102,241,0.6)] transition-all"
                  >
                    RESTART
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* ========== サイドパネル ========== */}
        <div className="flex flex-col gap-4 w-full max-w-[200px]">

          {/* NEXT */}
          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-4 shadow-[0_0_25px_rgba(6,182,212,0.08)]">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mb-3">NEXT</p>
            <div className="bg-slate-950/80 rounded-xl p-3 flex flex-col items-center justify-center gap-1 border border-white/5">
              <div className="w-12 h-12 relative"><PuyoBlock color={nextPair[1]} /></div>
              <div className="w-12 h-12 relative"><PuyoBlock color={nextPair[0]} /></div>
            </div>
          </div>

          {/* SCORE + LEVEL */}
          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-4 relative overflow-hidden shadow-[0_0_25px_rgba(217,70,239,0.08)]">
            <div className="absolute top-0 right-0 w-24 h-24 bg-fuchsia-500/10 rounded-full blur-3xl -mr-8 -mt-8 pointer-events-none" />
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mb-1">SCORE</p>
            <div
              className={`text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-emerald-300 via-teal-400 to-cyan-500 ${scoreFlash ? 'score-flash' : ''}`}
            >
              {score.toLocaleString()}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.15em]">LEVEL</p>
                <p className="text-2xl font-black text-indigo-400">{level}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.15em]">BEST</p>
                <p className="text-sm font-black text-yellow-400">{highScore.toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* 操作説明 */}
          <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4 text-[11px] font-medium text-slate-400">
            <table className="w-full">
              <tbody>
                {[
                  ['← →', '移動'],
                  ['↓', 'ソフト落下'],
                  ['↑ / Space', 'ハード落下'],
                  ['Z / X', '回転'],
                ].map(([key, desc]) => (
                  <tr key={key}>
                    <td className="py-1.5">
                      <kbd className="bg-slate-800/80 px-1.5 py-0.5 rounded text-slate-200 border border-slate-700 text-[10px]">
                        {key}
                      </kbd>
                    </td>
                    <td className="py-1.5 text-right">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ==============================
          モバイルタッチコントロール
          ============================== */}
      <div className="relative z-10 mt-6 flex flex-col items-center gap-3 md:hidden">
        {/* 上段: 回転ボタン */}
        <div className="flex gap-3">
          <TouchBtn
            label={<span className="text-lg">↺</span>}
            onPress={() => rotate(-1)}
            className="w-16 h-12 text-fuchsia-300"
          />
          <TouchBtn
            label={<span className="text-lg">⬆</span>}
            onPress={hardDrop}
            className="w-16 h-12 text-cyan-300"
          />
          <TouchBtn
            label={<span className="text-lg">↻</span>}
            onPress={() => rotate(1)}
            className="w-16 h-12 text-fuchsia-300"
          />
        </div>
        {/* 下段: 移動・落下 */}
        <div className="flex gap-3">
          <TouchBtn
            label={<span className="text-lg">◀</span>}
            onPress={() => move(-1)}
            className="w-16 h-12"
          />
          <TouchBtn
            label={<span className="text-lg">▼</span>}
            onPress={drop}
            className="w-16 h-12"
          />
          <TouchBtn
            label={<span className="text-lg">▶</span>}
            onPress={() => move(1)}
            className="w-16 h-12"
          />
        </div>
      </div>

    </div>
  );
}
