// PvP Pro — Damas (Checkers) engine — pure logic, no React/UI here.
// Tabuleiro 8x8; só as casas escuras (linha+coluna ímpar) são jogáveis, igual dama de
// verdade. Cell: 0 = vazia, 1 = peça sua, 2 = sua dama (promovida), 3 = peça do bot,
// 4 = dama do bot.
//
// Simplificação deliberada (demo casual, não um juiz oficial de damas): captura NÃO é
// obrigatória (dá pra escolher não capturar mesmo podendo) e cada jogada avança só UM
// passo ou UM salto por vez — sem corrente obrigatória de capturas múltiplas na mesma
// jogada. Mantém o clique "selecionar peça → clicar destino" simples, igual ao resto
// do hub, em vez de exigir uma sequência de escolhas no meio do lance.

export const SIZE = 8;

export type Cell = 0 | 1 | 2 | 3 | 4;
export type Board = Cell[][];
export type Player = 1 | 2; // 1 = você (peças 1/2), 2 = bot (peças 3/4)

export function isDark(row: number, col: number): boolean {
  return (row + col) % 2 === 1;
}

export function createEmptyBoard(): Board {
  const board: Board = Array.from({ length: SIZE }, () => Array<Cell>(SIZE).fill(0));
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      if (!isDark(row, col)) continue;
      if (row <= 2) board[row][col] = 3; // bot, três fileiras de cima
      else if (row >= 5) board[row][col] = 1; // você, três fileiras de baixo
    }
  }
  return board;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function ownerOf(cell: Cell): Player | 0 {
  if (cell === 1 || cell === 2) return 1;
  if (cell === 3 || cell === 4) return 2;
  return 0;
}

export function isKing(cell: Cell): boolean {
  return cell === 2 || cell === 4;
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

export type Move = {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  capturedR?: number;
  capturedC?: number;
};

/** Lances possíveis pra UMA peça (passo simples ou salto de captura), sem considerar
 *  se existe uma captura "melhor" em outra peça — essa decisão (preferir captura
 *  quando possível) fica a cargo de quem chama, não é regra obrigatória aqui. */
export function getPieceMoves(board: Board, r: number, c: number): Move[] {
  const cell = board[r][c];
  const player = ownerOf(cell);
  if (player === 0) return [];
  const king = isKing(cell);
  const forward = player === 1 ? -1 : 1;
  const dirs: [number, number][] = king
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : [[forward, -1], [forward, 1]];

  const moves: Move[] = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (!inBounds(nr, nc)) continue;
    const target = board[nr][nc];
    if (target === 0) {
      moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
      continue;
    }
    if (ownerOf(target) !== player) {
      const jr = nr + dr;
      const jc = nc + dc;
      if (inBounds(jr, jc) && board[jr][jc] === 0) {
        moves.push({ fromR: r, fromC: c, toR: jr, toC: jc, capturedR: nr, capturedC: nc });
      }
    }
  }
  return moves;
}

export function getAllValidMoves(board: Board, player: Player): Move[] {
  const moves: Move[] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (ownerOf(board[r][c]) === player) moves.push(...getPieceMoves(board, r, c));
    }
  }
  return moves;
}

/** Aplica um lance (já validado por `getPieceMoves`/`getAllValidMoves`) e devolve o
 *  tabuleiro resultante, já com promoção a dama se a peça chegou na última fileira. */
export function applyMove(board: Board, move: Move): Board {
  const next = cloneBoard(board);
  const moving = next[move.fromR][move.fromC];
  next[move.fromR][move.fromC] = 0;
  if (move.capturedR !== undefined && move.capturedC !== undefined) {
    next[move.capturedR][move.capturedC] = 0;
  }
  const player = ownerOf(moving);
  const reachedBackRow = player === 1 ? move.toR === 0 : move.toR === SIZE - 1;
  const promoted: Cell = player === 1 ? 2 : 4;
  next[move.toR][move.toC] = reachedBackRow ? promoted : moving;
  return next;
}

function countPieces(board: Board, player: Player): number {
  let n = 0;
  for (const row of board) for (const cell of row) if (ownerOf(cell) === player) n++;
  return n;
}

export type WinResult = { winner: Player } | null;

/** `nextToMove` = quem jogaria a seguir. Se esse jogador ficou sem peças ou sem
 *  nenhum lance possível, o OUTRO jogador vence (regra padrão de damas). */
export function checkWinner(board: Board, nextToMove: Player): WinResult {
  const other: Player = nextToMove === 1 ? 2 : 1;
  if (countPieces(board, nextToMove) === 0) return { winner: other };
  if (countPieces(board, other) === 0) return { winner: nextToMove };
  if (getAllValidMoves(board, nextToMove).length === 0) return { winner: other };
  return null;
}

/**
 * Escolhe a jogada do bot. Mesma filosofia dos outros jogos do hub: prioriza
 * capturas (jogada "correta" na maioria das damas), mas erra de propósito com
 * frequência pra ficar beatable — senão um bot que sempre captura quando pode vira
 * quase imbatível num tabuleiro 8x8.
 */
export function getBotMove(board: Board, botPlayer: Player, humanPlayer: Player): Move | null {
  const moves = getAllValidMoves(board, botPlayer);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  const TAKE_CAPTURE_CHANCE = 0.7; // prefere capturar quando pode, mas não sempre
  const BLUNDER_CHANCE = 0.5; // troca a jogada "melhor" por uma aleatória com frequência

  const captures = moves.filter((m) => m.capturedR !== undefined);
  const pool = captures.length > 0 && Math.random() < TAKE_CAPTURE_CHANCE ? captures : moves;

  if (Math.random() < BLUNDER_CHANCE) {
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // "Melhor" jogada do pool: prioriza captura (bônus maior se for uma dama adversária)
  // e, entre jogadas equivalentes, prefere avançar em direção à fileira de promoção.
  let best = pool[0];
  let bestScore = -Infinity;
  for (const m of pool) {
    let score = 0;
    if (m.capturedR !== undefined && m.capturedC !== undefined) {
      score += isKing(board[m.capturedR][m.capturedC]) ? 150 : 100;
    }
    score += botPlayer === 2 ? m.toR : SIZE - 1 - m.toR;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

/** Humano só pode escolher um destino que esteja entre os lances válidos daquela
 *  peça — usado pelo componente de tabuleiro pra saber o que destacar/aceitar. */
export function findMove(moves: Move[], toR: number, toC: number): Move | undefined {
  return moves.find((m) => m.toR === toR && m.toC === toC);
}
