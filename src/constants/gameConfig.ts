export const ROWS = 13; // yの範囲: 0〜12。y=0は隠しの一番上の段
export const COLS = 6;  // xの範囲: 0〜5

export const COLORS = {
  EMPTY: 0,
  RED: 1,
  GREEN: 2,
  BLUE: 3,
  YELLOW: 4,
} as const;

export type PuyoColor = typeof COLORS[keyof typeof COLORS];
export type GridData = PuyoColor[][];

// 落下ブロックの初期位置
export const SPAWN_X = 2;
export const SPAWN_Y = 0;

// スコア計算ルール
export const BASE_SCORE = 10;

// レベルアップに必要なスコア
export const LEVEL_SCORE_THRESHOLD = 600;

// レベルごとの落下速度（ms）: max(100, 800 - level * 60)
export const BASE_DROP_SPEED = 800;
export const DROP_SPEED_PER_LEVEL = 60;
export const MIN_DROP_SPEED = 100;

// PUYO_COLORS: ランダム生成に使う色IDの一覧
export const PUYO_COLORS: PuyoColor[] = [
  COLORS.RED,
  COLORS.GREEN,
  COLORS.BLUE,
  COLORS.YELLOW,
];
