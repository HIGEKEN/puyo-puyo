# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # 開発サーバー起動 (http://localhost:3000)
npm run build    # 本番ビルド
npm run lint     # ESLint実行
npm run start    # 本番サーバー起動 (build後)
```

## Stack

- **Next.js 16.2.2** — App Router (src/app/)
- **React 19.2.4** — Server Components default; interactive components require `"use client"`
- **TypeScript 5**, **Tailwind CSS v4** (`@import "tailwindcss"` syntax, no config file)
- **Framer Motion 12** — animations
- **lucide-react** — icons

> ⚠️ This is Next.js 16 with breaking API changes. Before editing routing/server-component patterns, check `node_modules/next/dist/docs/`.

## Architecture

ゲームロジックは React hooks + pure functions で構成されており、UI と完全に分離されている。

```
src/
├── app/            # Next.js App Router
│   ├── layout.tsx  # ルートレイアウト・メタデータ
│   ├── page.tsx    # エントリポイント（GameBoard を mount するだけ）
│   └── globals.css # Tailwind v4 + カスタムキーフレームアニメーション
├── constants/
│   └── gameConfig.ts   # ROWS, COLS, COLORS, スコア・レベル計算パラメータ
├── utils/
│   └── gameLogic.ts    # 純粋関数: createEmptyGrid, isSolid, applyGravity,
│                       #           resolveChains (BFS), getGhostY, getRandomPair
├── hooks/
│   └── usePuyoGame.ts  # ゲーム全状態管理 (useState/useEffect/rAF ループ)
│                       # GameState: 'PLAYING' | 'CHAIN_ANIMATION' | 'GAME_OVER'
└── components/
    ├── GameBoard.tsx    # ゲームUI全体・タッチコントロール
    └── PuyoBlock.tsx    # 1つのぷよセルの描画 (通常・ゴースト・消滅)
```

### ゲームループの流れ

1. `requestAnimationFrame` で落下タイマーを管理（`PLAYING` 状態のみ）
2. ピースが着地 → `lockPiece()` → `gameState = 'CHAIN_ANIMATION'`
3. `CHAIN_ANIMATION` useEffect がステートマシンとして動作:
   - `applyGravity()` → 重力落下 (200ms ディレイ)
   - `resolveChains()` BFS で4連結を検出・消去 (400ms ポップアニメ)
   - 連鎖が続く限り再帰; 終了したら `gameState = 'PLAYING'`
4. スポーン時にゲームオーバー判定 → `'GAME_OVER'`

### 座標系

- グリッドは `grid[y][x]`（行優先）
- `y=0` は隠し段（画面に表示されない）
- `y=1〜12` が表示される12段
- ぷよペアは「軸ぷよ(colorAxis)」と「サブぷよ(colorSub)」で構成
- `rotation`: 0=上, 1=右, 2=下, 3=左（サブの相対位置）

### ゴーストピース

`getGhostY()` (gameLogic.ts) が軸ぷよの落下先Y座標を計算し、
`usePuyoGame` がそれをもとに `ghostY` を公開。
`GameBoard` は ghost=true の `PuyoBlock` を絶対配置で描画する。

### スコア・レベル

- スコア = `poppedCount * BASE_SCORE * (comboCount + 1)`
- レベル = `Math.floor(score / LEVEL_SCORE_THRESHOLD) + 1`
- 落下速度 = `max(MIN_DROP_SPEED, BASE_DROP_SPEED - (level-1) * DROP_SPEED_PER_LEVEL)`
- ハイスコアは `localStorage` に永続化
