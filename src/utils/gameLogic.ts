import { ROWS, COLS, PuyoColor, GridData, COLORS, PUYO_COLORS } from '../constants/gameConfig';

export function createEmptyGrid(): GridData {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(COLORS.EMPTY));
}

// 特定の座標が壁や他のブロックで埋まっているか判定
export function isSolid(grid: GridData, x: number, y: number): boolean {
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return true;
  return grid[y][x] !== COLORS.EMPTY;
}

// ゴーストピース（落下先）のY座標を計算
export function getGhostY(
  grid: GridData,
  axisX: number,
  startY: number,
  rotation: number,
  getSubCoords: (x: number, y: number, rot: number) => { x: number; y: number }
): number {
  let ghostY = startY;
  while (true) {
    const nextY = ghostY + 1;
    const sub = getSubCoords(axisX, nextY, rotation);
    if (isSolid(grid, axisX, nextY) || isSolid(grid, sub.x, sub.y)) {
      break;
    }
    ghostY = nextY;
  }
  return ghostY;
}

// 空中に浮いているぷよを下へ落下させる（重力処理）
export function applyGravity(grid: GridData): { newGrid: GridData, hasDropped: boolean } {
  let hasDropped = false;
  const newGrid: GridData = grid.map(row => [...row]);

  for (let x = 0; x < COLS; x++) {
    const columnColors: PuyoColor[] = [];
    for (let y = ROWS - 1; y >= 0; y--) {
      if (newGrid[y][x] !== COLORS.EMPTY) {
        columnColors.push(newGrid[y][x]);
      }
    }

    let cursor = ROWS - 1;
    for (const color of columnColors) {
      if (newGrid[cursor][x] !== color) {
        hasDropped = true;
      }
      newGrid[cursor][x] = color;
      cursor--;
    }

    for (let y = cursor; y >= 0; y--) {
      if (newGrid[y][x] !== COLORS.EMPTY) hasDropped = true;
      newGrid[y][x] = COLORS.EMPTY;
    }
  }

  return { newGrid, hasDropped };
}

type Point = { x: number; y: number };

// 4つ以上繋がっているぷよを検出し、消去した盤面状態を返す
export function resolveChains(grid: GridData): { newGrid: GridData, poppedCount: number, poppedCells: Point[] } {
  const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const newGrid = grid.map(row => [...row]);
  const poppedCells: Point[] = [];

  const getNeighbors = (x: number, y: number) => {
    return [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]
      .filter(p => p.x >= 0 && p.x < COLS && p.y >= 0 && p.y < ROWS);
  };

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const color = grid[y][x];
      if (color === COLORS.EMPTY || visited[y][x]) continue;

      const group: Point[] = [];
      const queue: Point[] = [{ x, y }];
      visited[y][x] = true;

      while (queue.length > 0) {
        const curr = queue.shift()!;
        group.push(curr);

        for (const neighbor of getNeighbors(curr.x, curr.y)) {
          if (!visited[neighbor.y][neighbor.x] && grid[neighbor.y][neighbor.x] === color) {
            visited[neighbor.y][neighbor.x] = true;
            queue.push(neighbor);
          }
        }
      }

      if (group.length >= 4) {
        poppedCells.push(...group);
      }
    }
  }

  poppedCells.forEach(p => {
    newGrid[p.y][p.x] = COLORS.EMPTY;
  });

  return { newGrid, poppedCount: poppedCells.length, poppedCells };
}

// 次の落下ピースをランダム生成
export function getRandomPair(): [PuyoColor, PuyoColor] {
  return [
    PUYO_COLORS[Math.floor(Math.random() * PUYO_COLORS.length)],
    PUYO_COLORS[Math.floor(Math.random() * PUYO_COLORS.length)],
  ];
}
