// PvP Pro — Dominó engine — pura lógica, sem React/UI aqui.
// Jogo de dominó "bloqueio" clássico com o baralho padrão de 28 peças (double-six,
// de [0,0] até [6,6]). 7 peças pra você, 7 pro bot, as 14 restantes ficam no monte
// pra comprar quando não tiver lance válido na mão.
//
// Simplificação deliberada: a primeira peça da partida é sempre jogada por VOCÊ (não
// tem a regra tradicional de "quem tem a maior carroça começa") — mantém consistente
// com os outros jogos do hub, onde o humano sempre começa a partida.

export type Tile = [number, number];

export function createDeck(): Tile[] {
  const deck: Tile[] = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      deck.push([a, b]);
    }
  }
  return deck;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export type DominoState = {
  humanHand: Tile[];
  botHand: Tile[];
  boneyard: Tile[];
  /** Peças já jogadas, na ordem, já ORIENTADAS pra exibição (tile[0] é a ponta que
   *  ficou voltada pro lado esquerdo da corrente). */
  chain: Tile[];
  leftEnd: number | null;
  rightEnd: number | null;
};

export function createInitialState(): DominoState {
  const deck = shuffle(createDeck());
  return {
    humanHand: deck.slice(0, 7),
    botHand: deck.slice(7, 14),
    boneyard: deck.slice(14),
    chain: [],
    leftEnd: null,
    rightEnd: null,
  };
}

function tileMatches(tile: Tile, end: number): boolean {
  return tile[0] === end || tile[1] === end;
}

/** Quais peças da mão podem ser jogadas agora (em qualquer uma das pontas, ou
 *  qualquer peça se a corrente ainda estiver vazia). */
export function getPlayableTiles(hand: Tile[], state: DominoState): Tile[] {
  if (state.leftEnd === null || state.rightEnd === null) return hand;
  return hand.filter((t) => tileMatches(t, state.leftEnd!) || tileMatches(t, state.rightEnd!));
}

/** Joga uma peça da mão de `who` ("human" | "bot"). Quando a peça serve nas DUAS
 *  pontas (ambíguo), prefere a ponta esquerda por padrão — simplificação pra não
 *  precisar de um segundo clique perguntando "qual lado?". Retorna `null` se a peça
 *  não está na mão ou não serve em nenhuma ponta. */
export function playTile(state: DominoState, who: "human" | "bot", tile: Tile): DominoState | null {
  const hand = who === "human" ? state.humanHand : state.botHand;
  const idx = hand.findIndex(([a, b]) => a === tile[0] && b === tile[1]);
  if (idx === -1) return null;

  const nextHand = hand.filter((_, i) => i !== idx);
  const chain = [...state.chain];
  let leftEnd = state.leftEnd;
  let rightEnd = state.rightEnd;

  if (leftEnd === null || rightEnd === null) {
    // Primeira peça da corrente: abre os dois lados com os valores da própria peça.
    chain.push(tile);
    leftEnd = tile[0];
    rightEnd = tile[1];
  } else if (tileMatches(tile, leftEnd)) {
    // Encaixa na ponta esquerda: o valor que bate com `leftEnd` vira a NOVA ponta
    // esquerda (fica do lado de fora), o outro valor vira o encontro com a corrente.
    const [a, b] = tile;
    const outer = a === leftEnd ? b : a;
    chain.unshift([outer, leftEnd]);
    leftEnd = outer;
  } else if (tileMatches(tile, rightEnd)) {
    const [a, b] = tile;
    const outer = a === rightEnd ? b : a;
    chain.push([rightEnd, outer]);
    rightEnd = outer;
  } else {
    return null;
  }

  return {
    humanHand: who === "human" ? nextHand : state.humanHand,
    botHand: who === "bot" ? nextHand : state.botHand,
    boneyard: state.boneyard,
    chain,
    leftEnd,
    rightEnd,
  };
}

/** Compra uma peça do monte pra mão de `who`. Retorna o mesmo estado se o monte
 *  estiver vazio (nada pra comprar). */
export function drawFromBoneyard(state: DominoState, who: "human" | "bot"): DominoState {
  if (state.boneyard.length === 0) return state;
  const [drawn, ...restBoneyard] = state.boneyard;
  return {
    ...state,
    boneyard: restBoneyard,
    humanHand: who === "human" ? [...state.humanHand, drawn] : state.humanHand,
    botHand: who === "bot" ? [...state.botHand, drawn] : state.botHand,
  };
}

function pipSum(hand: Tile[]): number {
  return hand.reduce((acc, [a, b]) => acc + a + b, 0);
}

export type RoundResult = { winner: 1 | 2 | "draw"; reason: "emptyHand" | "blocked" } | null;

/**
 * Chama isso logo depois que `justMoved` jogar uma peça. Resolve tudo que precisa
 * acontecer até alguém realmente poder jogar de novo: compra do monte pro próximo
 * jogador se ele não tiver lance, pula a vez dele se nem comprando resolver (monte
 * seco), e detecta fim de rodada (mão vazia ou os dois travados — nesse caso quem tem
 * menos pontos na mão vence). Devolve o estado já atualizado e de quem é a vez,
 * pronto pra só dar `setDominoState`/`setTurn` com o resultado. */
export function resolveAfterPlay(
  state: DominoState,
  justMoved: 1 | 2,
): { state: DominoState; turn: 1 | 2; result: RoundResult } {
  if (state.humanHand.length === 0) return { state, turn: justMoved, result: { winner: 1, reason: "emptyHand" } };
  if (state.botHand.length === 0) return { state, turn: justMoved, result: { winner: 2, reason: "emptyHand" } };

  let next: 1 | 2 = justMoved === 1 ? 2 : 1;
  let working = state;

  // No máximo 2 voltas (só existem 2 jogadores) — evita loop infinito por garantia.
  for (let guard = 0; guard < 4; guard++) {
    let playable = getPlayableTiles(next === 1 ? working.humanHand : working.botHand, working);
    while (playable.length === 0 && working.boneyard.length > 0) {
      working = drawFromBoneyard(working, next === 1 ? "human" : "bot");
      playable = getPlayableTiles(next === 1 ? working.humanHand : working.botHand, working);
    }
    if (playable.length > 0) return { state: working, turn: next, result: null };

    // `next` continua sem lance e o monte já secou — a vez dele é pulada.
    const otherPlayable = getPlayableTiles(next === 1 ? working.botHand : working.humanHand, working);
    if (otherPlayable.length === 0) {
      // Os dois travados e sem monte: acabou por bloqueio, compara os pips na mão.
      const humanPips = pipSum(working.humanHand);
      const botPips = pipSum(working.botHand);
      const winner: 1 | 2 | "draw" = humanPips === botPips ? "draw" : humanPips < botPips ? 1 : 2;
      return { state: working, turn: next, result: { winner, reason: "blocked" } };
    }
    next = next === 1 ? 2 : 1; // devolve a vez pra quem ainda consegue jogar
  }
  return { state: working, turn: next, result: { winner: "draw", reason: "blocked" } };
}

/**
 * Escolhe a jogada do bot. Heurística simples (não minimax — a árvore de dominó com
 * informação escondida da mão do adversário não se presta bem a isso): prioriza
 * jogar a peça que esvazia a mão (vitória), senão prefere "gastar" peças pesadas
 * (dobradas ou de pip alto) primeiro. Com a mesma filosofia de válvula de escape dos
 * outros bots do hub: erra de propósito com frequência pra continuar beatable.
 */
export function getBotMove(state: DominoState): Tile | null {
  const playable = getPlayableTiles(state.botHand, state);
  if (playable.length === 0) return null;
  if (playable.length === 1) return playable[0];

  const BLUNDER_CHANCE = 0.45; // troca a jogada "melhor" por uma aleatória com frequência

  // (O caso de "jogar a última peça da mão e vencer na hora" já está coberto pelo
  // atalho `playable.length === 1` logo acima — se restasse só 1 peça jogável e ela
  // fechasse a mão, já teria retornado ali.)

  if (Math.random() < BLUNDER_CHANCE) {
    return playable[Math.floor(Math.random() * playable.length)];
  }

  // "Melhor" jogada: prioriza peças com pip total mais alto (gasta as pesadas antes).
  let best = playable[0];
  let bestScore = -1;
  for (const t of playable) {
    const score = t[0] + t[1] + (t[0] === t[1] ? 3 : 0); // bônus leve pra dobradas
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}
