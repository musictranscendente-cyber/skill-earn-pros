// PvP Pro — Batalha Naval (Battleship) engine — pure logic, no React/UI here.
// Tabuleiro 7x7 reduzido (não o clássico 10x10) de propósito: fica rápido o
// suficiente pra caber no mesmo ritmo "partida curta" dos outros jogos do hub, em vez
// de uma partida de batalha naval de verdade que pode levar bem mais tempo.
//
// Simplificação deliberada: os navios de AMBOS os lados (você e o bot) são
// posicionados automaticamente e aleatoriamente no início da partida — sem etapa de
// "arrastar seus navios no tabuleiro" antes de jogar, igual ao resto do hub onde é só
// escolher a aposta e já cai direto pro tabuleiro.

export const SIZE = 7;
export const SHIP_SIZES = [4, 3, 2];

/** 0 = água sem navio, N (1,2,3...) = célula ocupada pelo navio de id N. */
export type ShipGrid = number[][];
/** 0 = não atirado ainda, 1 = água (erro), 2 = acerto. */
export type ShotMark = 0 | 1 | 2;
export type ShotGrid = ShotMark[][];

export function createEmptyShipGrid(): ShipGrid {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

export function createEmptyShotGrid(): ShotGrid {
  return Array.from({ length: SIZE }, () => Array<ShotMark>(SIZE).fill(0));
}

/** Posiciona todos os navios de `SHIP_SIZES` num tabuleiro vazio, sem sobrepor —
 *  encosta (sem "água ao redor" obrigatória) é permitido, pra manter simples. */
export function placeShipsRandom(): ShipGrid {
  const grid = createEmptyShipGrid();
  let shipId = 1;
  for (const size of SHIP_SIZES) {
    let placed = false;
    let guard = 0;
    while (!placed && guard < 500) {
      guard++;
      const horizontal = Math.random() < 0.5;
      const r = Math.floor(Math.random() * SIZE);
      const c = Math.floor(Math.random() * SIZE);
      const cells: [number, number][] = [];
      for (let i = 0; i < size; i++) {
        const rr = horizontal ? r : r + i;
        const cc = horizontal ? c + i : c;
        cells.push([rr, cc]);
      }
      const fits = cells.every(([rr, cc]) => rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && grid[rr][cc] === 0);
      if (!fits) continue;
      for (const [rr, cc] of cells) grid[rr][cc] = shipId;
      placed = true;
    }
    shipId++;
  }
  return grid;
}

/** Dispara numa célula. Retorna null se a célula já tinha sido tentada antes (clique
 *  inválido — a UI já evita isso, mas a função se protege sozinha). */
export function fireAt(shotGrid: ShotGrid, shipGrid: ShipGrid, r: number, c: number): { shotGrid: ShotGrid; hit: boolean } | null {
  if (shotGrid[r][c] !== 0) return null;
  const next = shotGrid.map((row) => [...row]);
  const hit = shipGrid[r][c] !== 0;
  next[r][c] = hit ? 2 : 1;
  return { shotGrid: next, hit };
}

export function isShipSunk(shipGrid: ShipGrid, shotGrid: ShotGrid, shipId: number): boolean {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (shipGrid[r][c] === shipId && shotGrid[r][c] !== 2) return false;
    }
  }
  return true;
}

/** Frota inteira afundada = toda célula com navio já foi acertada. */
export function isFleetDestroyed(shipGrid: ShipGrid, shotGrid: ShotGrid): boolean {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (shipGrid[r][c] !== 0 && shotGrid[r][c] !== 2) return false;
    }
  }
  return true;
}

function untriedCells(shotGrid: ShotGrid): [number, number][] {
  const cells: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (shotGrid[r][c] === 0) cells.push([r, c]);
  return cells;
}

function neighbors(r: number, c: number): [number, number][] {
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(
    ([rr, cc]) => rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE,
  ) as [number, number][];
}

/**
 * Escolhe onde o bot atira. Modo "caça e destrói" clássico: se já tem um acerto
 * pendente (navio atingido mas ainda não afundado), tenta uma célula vizinha a esse
 * acerto; senão, atira em qualquer célula ainda não tentada. Com uma chance de
 * "ignorar a pista" de propósito — igual aos outros bots do hub — pra não ficar
 * certeiro demais e manter o demo divertido/beatable.
 */
export function getBotShot(shotsOnHuman: ShotGrid, humanShips: ShipGrid): [number, number] {
  const TARGET_CHANCE = 0.75; // segue uma pista de acerto na maioria das vezes, não sempre

  const pendingHits: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (shotsOnHuman[r][c] === 2 && !isShipSunk(humanShips, shotsOnHuman, humanShips[r][c])) {
        pendingHits.push([r, c]);
      }
    }
  }

  if (pendingHits.length > 0 && Math.random() < TARGET_CHANCE) {
    const candidates: [number, number][] = [];
    for (const [hr, hc] of pendingHits) {
      for (const [nr, nc] of neighbors(hr, hc)) {
        if (shotsOnHuman[nr][nc] === 0) candidates.push([nr, nc]);
      }
    }
    if (candidates.length > 0) return candidates[Math.floor(Math.random() * candidates.length)];
  }

  const untried = untriedCells(shotsOnHuman);
  return untried[Math.floor(Math.random() * untried.length)];
}
