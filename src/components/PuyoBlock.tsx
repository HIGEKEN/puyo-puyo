"use client";
import { motion, AnimatePresence } from 'framer-motion';
import { PuyoColor, COLORS } from '../constants/gameConfig';

interface PuyoBlockProps {
  color: PuyoColor;
  isPopping?: boolean;
  isGhost?: boolean;
}

const COLOR_STYLES: Record<number, {
  gradient: string;
  glow: string;
  border: string;
  eyeColor: string;
}> = {
  [COLORS.RED]: {
    gradient: 'from-rose-300 via-red-400 to-red-600',
    glow: 'shadow-[0_0_14px_rgba(239,68,68,0.7),0_0_28px_rgba(239,68,68,0.3)]',
    border: 'border-red-300/40',
    eyeColor: '#7f1d1d',
  },
  [COLORS.GREEN]: {
    gradient: 'from-emerald-300 via-green-400 to-green-600',
    glow: 'shadow-[0_0_14px_rgba(34,197,94,0.7),0_0_28px_rgba(34,197,94,0.3)]',
    border: 'border-green-300/40',
    eyeColor: '#14532d',
  },
  [COLORS.BLUE]: {
    gradient: 'from-sky-300 via-blue-400 to-blue-600',
    glow: 'shadow-[0_0_14px_rgba(59,130,246,0.7),0_0_28px_rgba(59,130,246,0.3)]',
    border: 'border-blue-300/40',
    eyeColor: '#1e3a5f',
  },
  [COLORS.YELLOW]: {
    gradient: 'from-yellow-200 via-yellow-300 to-amber-500',
    glow: 'shadow-[0_0_14px_rgba(234,179,8,0.7),0_0_28px_rgba(234,179,8,0.3)]',
    border: 'border-yellow-200/40',
    eyeColor: '#713f12',
  },
};

const GHOST_STYLES: Record<number, string> = {
  [COLORS.RED]:    'border-2 border-red-400/50 bg-red-500/10',
  [COLORS.GREEN]:  'border-2 border-green-400/50 bg-green-500/10',
  [COLORS.BLUE]:   'border-2 border-blue-400/50 bg-blue-500/10',
  [COLORS.YELLOW]: 'border-2 border-yellow-400/50 bg-yellow-500/10',
};

function PuyoFace({ eyeColor }: { eyeColor: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
      {/* 目 */}
      <div className="flex gap-[18%] mt-[5%]" style={{ width: '62%' }}>
        <div
          className="rounded-full aspect-square"
          style={{ width: '38%', background: eyeColor, boxShadow: `0 1px 2px rgba(0,0,0,0.4)` }}
        />
        <div
          className="rounded-full aspect-square"
          style={{ width: '38%', background: eyeColor, boxShadow: `0 1px 2px rgba(0,0,0,0.4)` }}
        />
      </div>
      {/* 口 (半円の笑顔) */}
      <div
        className="mt-[6%] rounded-b-full border-b-2 border-x border-x-transparent"
        style={{
          width: '44%',
          height: '22%',
          borderColor: eyeColor,
          opacity: 0.7,
        }}
      />
    </div>
  );
}

export function PuyoBlock({ color, isPopping = false, isGhost = false }: PuyoBlockProps) {
  if (color === COLORS.EMPTY) {
    return <div className="w-full h-full" />;
  }

  const style = COLOR_STYLES[color];

  if (isGhost) {
    return (
      <div className={`w-full h-full rounded-full ${GHOST_STYLES[color]}`} />
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        key="puyo"
        initial={{ scale: 0.7, opacity: 0 }}
        animate={
          isPopping
            ? { scale: [1, 1.4, 0], opacity: [1, 1, 0], rotate: [0, 15, -15, 0] }
            : { scale: 1, opacity: 1 }
        }
        exit={{ scale: 0, opacity: 0 }}
        transition={{
          duration: isPopping ? 0.4 : 0.15,
          ease: isPopping ? 'easeOut' : 'backOut',
        }}
        className={`
          w-full h-full rounded-full
          bg-gradient-to-br ${style.gradient}
          border ${style.border}
          ${style.glow}
          relative overflow-hidden
        `}
      >
        {/* 光沢ハイライト（上部） */}
        <div className="absolute top-[10%] left-[18%] w-[35%] h-[35%] bg-white/50 rounded-full blur-[1px]" />
        {/* 光沢ハイライト（サブ） */}
        <div className="absolute top-[8%] left-[50%] w-[18%] h-[18%] bg-white/30 rounded-full" />

        {/* 顔 */}
        {style && <PuyoFace eyeColor={style.eyeColor} />}

        {/* ポップ時のリングエフェクト */}
        {isPopping && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0.8 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-white/60"
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
