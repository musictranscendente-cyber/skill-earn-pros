import { createFileRoute, Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Layout } from "@/components/Layout";
import { GridBackground } from "@/components/Background";
import { Connect4Board } from "@/components/connect4/Board";
import {
  createEmptyBoard,
  dropPiece,
  checkWinner,
  isBoardFull,
  getBotMove,
} from "@/lib/connect4";
import { TicTacToeBoard } from "@/components/tictactoe/Board";
import {
  createEmptyBoard as createEmptyTTTBoard,
  placeMark,
  checkWinner as checkWinnerTTT,
  isBoardFull as isBoardFullTTT,
  getBotMove as getBotMoveTTT,
} from "@/lib/tictactoe";
import { CheckersBoard } from "@/components/checkers/Board";
import {
  createEmptyBoard as createEmptyCheckersBoard,
  getPieceMoves as getCheckersPieceMoves,
  findMove as findCheckersMove,
  applyMove as applyCheckersMove,
  checkWinner as checkWinnerCheckers,
  getBotMove as getBotMoveCheckers,
  type Board as CheckersBoardType,
} from "@/lib/checkers";
import { BattleshipBoard } from "@/components/battleship/Board";
import {
  placeShipsRandom,
  createEmptyShotGrid,
  fireAt,
  isFleetDestroyed,
  getBotShot,
} from "@/lib/battleship";
import { DominoBoard } from "@/components/domino/Board";
import {
  createInitialState as createInitialDominoState,
  playTile as playDominoTile,
  resolveAfterPlay as resolveDominoAfterPlay,
  getBotMove as getBotMoveDomino,
  type DominoState,
  type Tile as DominoTileType,
} from "@/lib/domino";
import { useLang } from "@/lib/i18n";
import {
  playClick,
  playDrop,
  playFound,
  playMoney,
  playLose,
  playDraw,
  initSoundPreference,
  isSoundEnabled,
  setSoundEnabled,
} from "@/lib/sound";
import { Gamepad2, Search, Swords, Trophy, RotateCcw, Flame, Volume2, VolumeX, ChevronLeft, Lock, GripHorizontal, Coins } from "lucide-react";
import {
  Connect4Thumb,
  CheckersThumb,
  DominoThumb,
  TicTacToeThumb,
  PoolThumb,
  ChessThumb,
  CardsThumb,
  BattleshipThumb,
  RacingThumb,
  QuizThumb,
  MazeThumb,
  SudokuThumb,
  ArenaThumb,
  PingPongThumb,
  AirHockeyThumb,
} from "@/components/play/GameThumbs";

/** 20/09/2026: deixa a Home linkar direto pro jogo — `/play?start=connect4` já abre
 *  com o Lig-4 selecionado (mesmo efeito de clicar no card dele aqui dentro), em vez
 *  de cair sempre na tela de escolher o jogo. Mesmo padrão do `?amount=` em
 *  genesis.tsx (deep-link pra uma tier específica). */
type PlaySearch = { start?: string };

export const Route = createFileRoute("/play")({
  validateSearch: (search: Record<string, unknown>): PlaySearch => ({
    start: typeof search.start === "string" ? search.start : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Play Demo — PvP Pro" },
      { name: "description", content: "Free open demo — feel what a PvP Pro duel is like before launch. Simulated match, real gameplay: Connect 4, Tic-Tac-Toe, Checkers, Battleship and Dominoes against a bot opponent." },
      { property: "og:url", content: "/play" },
    ],
    links: [{ rel: "canonical", href: "/play" }],
  }),
  component: PlayPage,
});

const STAKES = [1, 5, 10, 20, 50, 100];
// Lista grande de propósito (e com "jeito de gente" — apelido comum + número/ponto/
// underline, em vez do padrão "AdjetivoSubstantivo" repetitivo tipo "ShadowByte") pra
// escolha aleatória em beginSearch() abaixo não repetir o mesmo adversário toda hora.
const OPPONENTS = [
  { name: "kaio_gg", emoji: "🎮" },
  { name: "mari.silva", emoji: "🌸" },
  { name: "theo_ttv", emoji: "📺" },
  { name: "duda_br", emoji: "🔥" },
  { name: "rafa_x", emoji: "⚡️" },
  { name: "bia.games", emoji: "🎲" },
  { name: "gabs07", emoji: "🚀" },
  { name: "enzo_pro", emoji: "🏆" },
  { name: "lara.vibes", emoji: "🌈" },
  { name: "pedro_h", emoji: "🦊" },
  { name: "analuiza", emoji: "🌙" },
  { name: "vitin22", emoji: "⭐️" },
  { name: "sofia.gg", emoji: "💎" },
  { name: "miguelzin", emoji: "🐺" },
  { name: "julia_br", emoji: "🍀" },
  { name: "bernardo_x", emoji: "🛡️" },
  { name: "helena99", emoji: "🦋" },
  { name: "davi_gamer", emoji: "🎯" },
  { name: "valentina.s", emoji: "🌺" },
  { name: "arthur_ttv", emoji: "📸" },
  { name: "manu_br", emoji: "🎪" },
  { name: "joaovictor", emoji: "🐍" },
  { name: "alice.gg", emoji: "🎀" },
  { name: "gustavo07", emoji: "🦅" },
  { name: "laura_m", emoji: "🌟" },
  { name: "bryan_x", emoji: "🔱" },
  { name: "isadora99", emoji: "🌻" },
  { name: "felipe_br", emoji: "🐯" },
  { name: "clara.gg", emoji: "🎨" },
  { name: "matheus_ttv", emoji: "🎬" },
  { name: "yasmin22", emoji: "💫" },
  { name: "caiosilva", emoji: "🐉" },
  { name: "livia_br", emoji: "🦁" },
  { name: "nicolas07", emoji: "⚔️" },
  { name: "amanda.gg", emoji: "🌼" },
  { name: "otavio_x", emoji: "🦂" },
  { name: "carol99", emoji: "🎈" },
  { name: "leo_gamer", emoji: "🐲" },
  { name: "nathalia_b", emoji: "🌷" },
  { name: "pietro.x", emoji: "🚁" },
  { name: "beatriz22", emoji: "🎊" },
  { name: "samuel_br", emoji: "🏹" },
  { name: "luiza.gg", emoji: "🦄" },
  { name: "thiago07", emoji: "🌊" },
  { name: "camila_x", emoji: "🎭" },
  { name: "rodrigo99", emoji: "🗡️" },
];
const CONFETTI_COLORS = ["#8A2EFF", "#00B2FF", "#facc15", "#34d399", "#f472b6"];

/** 22/12/2026: 3 jogos novos liberados (Damas, Batalha Naval, Dominó), junto com o
 *  Lig-4 e o Jogo da Velha já existentes — todos os ids válidos de `?start=` e do
 *  estado `selectedGame` moram aqui. */
type PlayableGameId = "connect4" | "tictactoe" | "checkers" | "battleship" | "domino";
const PLAYABLE_GAME_IDS: PlayableGameId[] = ["connect4", "tictactoe", "checkers", "battleship", "domino"];

// 01/10/2026: jogos "Disponível agora" (available: true) sempre na frente da lista,
// a pedido do usuário — o resto ("Em breve") vem depois, em qualquer ordem.
const GAMES = [
  { id: "connect4" as const, Thumb: Connect4Thumb, titleKey: "play.games.connect4" as const, available: true },
  { id: "tictactoe" as const, Thumb: TicTacToeThumb, titleKey: "play.games.tictactoe" as const, available: true },
  { id: "checkers" as const, Thumb: CheckersThumb, titleKey: "play.games.checkers" as const, available: true },
  { id: "battleship" as const, Thumb: BattleshipThumb, titleKey: "play.games.battleship" as const, available: true },
  { id: "domino" as const, Thumb: DominoThumb, titleKey: "play.games.domino" as const, available: true },
  { id: "pool" as const, Thumb: PoolThumb, titleKey: "play.games.pool" as const, available: false },
  { id: "chess" as const, Thumb: ChessThumb, titleKey: "play.games.chess" as const, available: false },
  { id: "truco" as const, Thumb: CardsThumb, titleKey: "play.games.truco" as const, available: false },
  { id: "racing" as const, Thumb: RacingThumb, titleKey: "play.games.racing" as const, available: false },
  { id: "quiz" as const, Thumb: QuizThumb, titleKey: "play.games.quiz" as const, available: false },
  { id: "maze" as const, Thumb: MazeThumb, titleKey: "play.games.maze" as const, available: false },
  { id: "arena" as const, Thumb: ArenaThumb, titleKey: "play.games.arena" as const, available: false },
  { id: "sudoku" as const, Thumb: SudokuThumb, titleKey: "play.games.sudoku" as const, available: false },
  { id: "pingpong" as const, Thumb: PingPongThumb, titleKey: "play.games.pingpong" as const, available: false },
  { id: "airhockey" as const, Thumb: AirHockeyThumb, titleKey: "play.games.airhockey" as const, available: false },
];

type Stage = "select" | "intro" | "searching" | "found" | "playing" | "result";
type ResultType = "win" | "lose" | "draw" | null;

/** 22/12/2026: estado inicial da Batalha Naval — navios de VOCÊ e do bot colocados
 *  aleatoriamente (ver lib/battleship.ts), duas grades de tiro vazias. Fica aqui (não
 *  dentro de battleship.ts) porque é só o "pacote" de estado que esta tela usa, não
 *  lógica do jogo em si. */
function createInitialBattleshipState() {
  return {
    humanShips: placeShipsRandom(),
    botShips: placeShipsRandom(),
    shotsOnHuman: createEmptyShotGrid(),
    shotsOnBot: createEmptyShotGrid(),
  };
}

function PlayPage() {
  const { t } = useLang();
  const searchParams = Route.useSearch();
  const [stage, setStage] = useState<Stage>("select");
  const [selectedGame, setSelectedGame] = useState<PlayableGameId>("connect4");
  const [stake, setStake] = useState(5);
  // 01/10/2026: tipo genérico (não mais só o `Board` do Lig-4) — connect4.ts e
  // tictactoe.ts usam exatamente o mesmo "formato" de dados (matriz de 0/1/2), só o
  // TAMANHO do tabuleiro e como uma jogada é feita mudam entre os dois jogos.
  const [board, setBoard] = useState<(0 | 1 | 2)[][]>(() => createEmptyBoard());
  // 22/12/2026: Damas, Batalha Naval e Dominó têm um "formato" de dado bem diferente
  // do board genérico acima (dama precisa de dono+dama por célula, batalha naval são
  // duas grades por lado, dominó nem é uma grade) — em vez de forçar tudo no mesmo
  // tipo, cada um ganha seu próprio slot de estado.
  const [checkersBoard, setCheckersBoard] = useState<CheckersBoardType>(() => createEmptyCheckersBoard());
  const [shipsState, setShipsState] = useState(() => createInitialBattleshipState());
  const [dominoState, setDominoState] = useState<DominoState>(() => createInitialDominoState());
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winLine, setWinLine] = useState<[number, number][] | null>(null);
  const [resultType, setResultType] = useState<ResultType>(null);
  const [opponent, setOpponent] = useState(OPPONENTS[0]);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    initSoundPreference();
    setSoundOn(isSoundEnabled());
  }, []);

  // 20/09/2026: chegou aqui via um link com "?start=connect4" (ex: o card do Lig-4 na
  // Home) — pula direto pra tela de escolher a aposta, sem passar pela grade de
  // seleção de jogo de novo. Só dispara a partir de "select" (não interfere se a
  // pessoa já estiver no meio de uma partida e o parâmetro continuar na URL).
  // 22/12/2026: estendido pros 3 jogos novos — qualquer id em `PLAYABLE_GAME_IDS`
  // seleciona o jogo certo, não só connect4/tictactoe.
  useEffect(() => {
    if (stage !== "select") return;
    if (searchParams.start && (PLAYABLE_GAME_IDS as string[]).includes(searchParams.start)) {
      setSelectedGame(searchParams.start as PlayableGameId);
      setStage("intro");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.start]);

  function toggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playClick();
  }

  // 22/12/2026: reinicia TODOS os slots de estado de jogo de uma vez (mesmo os dos
  // jogos que não foram selecionados agora) — mais simples e seguro do que tentar
  // resetar só o jogo certo e arriscar esquecer algum, já que é uma operação barata.
  function resetBoardsFor(game: PlayableGameId) {
    setBoard(game === "connect4" ? createEmptyBoard() : createEmptyTTTBoard());
    setCheckersBoard(createEmptyCheckersBoard());
    setShipsState(createInitialBattleshipState());
    setDominoState(createInitialDominoState());
  }

  function beginSearch() {
    playClick();
    setOpponent(OPPONENTS[Math.floor(Math.random() * OPPONENTS.length)]);
    resetBoardsFor(selectedGame);
    setWinLine(null);
    setResultType(null);
    setTurn(1);
    setStage("searching");
  }

  useEffect(() => {
    if (stage !== "searching") return;
    const id = setTimeout(() => {
      playFound();
      setStage("found");
    }, 1600);
    return () => clearTimeout(id);
  }, [stage]);

  function startMatch() {
    playClick();
    resetBoardsFor(selectedGame);
    setWinLine(null);
    setResultType(null);
    setTurn(1);
    setStage("playing");
  }

  function handleDrop(col: number) {
    if (stage !== "playing" || turn !== 1 || selectedGame !== "connect4") return;
    const dropped = dropPiece(board, col, 1);
    if (!dropped) return;
    playDrop(dropped.row);
    setBoard(dropped.board);
    const win = checkWinner(dropped.board);
    if (win) {
      setWinLine(win.line);
      setResultType(win.winner === 1 ? "win" : "lose");
      setStage("result");
      return;
    }
    if (isBoardFull(dropped.board)) {
      setResultType("draw");
      setStage("result");
      return;
    }
    setTurn(2);
  }

  // 01/10/2026: equivalente do handleDrop acima, mas pro Jogo da Velha — clique direto
  // na célula (sem "cair" por gravidade). Reaproveita o som de clique (`playClick`) em
  // vez do "clack + thud" do Lig-4 (`playDrop`), que foi desenhado pra peça caindo.
  function handleCellClick(row: number, col: number) {
    if (stage !== "playing" || turn !== 1 || selectedGame !== "tictactoe") return;
    const placed = placeMark(board, row, col, 1);
    if (!placed) return;
    playClick();
    setBoard(placed.board);
    const win = checkWinnerTTT(placed.board);
    if (win) {
      setWinLine(win.line);
      setResultType(win.winner === 1 ? "win" : "lose");
      setStage("result");
      return;
    }
    if (isBoardFullTTT(placed.board)) {
      setResultType("draw");
      setStage("result");
      return;
    }
    setTurn(2);
  }

  // 22/12/2026: handler novo pra Damas — recebe origem+destino direto do componente
  // (que já sabe quais destinos são válidos pra peça selecionada), só confirma o
  // lance exato aqui e aplica.
  function handleCheckersMove(fromR: number, fromC: number, toR: number, toC: number) {
    if (stage !== "playing" || turn !== 1 || selectedGame !== "checkers") return;
    const pieceMoves = getCheckersPieceMoves(checkersBoard, fromR, fromC);
    const move = findCheckersMove(pieceMoves, toR, toC);
    if (!move) return;
    playClick();
    const next = applyCheckersMove(checkersBoard, move);
    setCheckersBoard(next);
    const win = checkWinnerCheckers(next, 2);
    if (win) {
      setResultType(win.winner === 1 ? "win" : "lose");
      setStage("result");
      return;
    }
    setTurn(2);
  }

  // 22/12/2026: handler novo pra Batalha Naval — atira numa célula das "águas
  // inimigas" (grade do bot).
  function handleBattleshipFire(r: number, c: number) {
    if (stage !== "playing" || turn !== 1 || selectedGame !== "battleship") return;
    const fired = fireAt(shipsState.shotsOnBot, shipsState.botShips, r, c);
    if (!fired) return;
    playClick();
    setShipsState({ ...shipsState, shotsOnBot: fired.shotGrid });
    if (isFleetDestroyed(shipsState.botShips, fired.shotGrid)) {
      setResultType("win");
      setStage("result");
      return;
    }
    setTurn(2);
  }

  // 22/12/2026: handler novo pro Dominó — joga uma peça da sua mão; `resolveAfterPlay`
  // já cuida de compra automática do monte e de pular a vez de quem fica travado.
  function handleDominoPlay(tile: DominoTileType) {
    if (stage !== "playing" || turn !== 1 || selectedGame !== "domino") return;
    const played = playDominoTile(dominoState, "human", tile);
    if (!played) return;
    playClick();
    const resolved = resolveDominoAfterPlay(played, 1);
    setDominoState(resolved.state);
    if (resolved.result) {
      setResultType(resolved.result.winner === 1 ? "win" : resolved.result.winner === 2 ? "lose" : "draw");
      setStage("result");
      return;
    }
    setTurn(resolved.turn);
  }

  useEffect(() => {
    if (stage !== "playing" || turn !== 2) return;
    const id = setTimeout(() => {
      if (selectedGame === "connect4") {
        const col = getBotMove(board, 2, 1);
        if (col < 0) return;
        const dropped = dropPiece(board, col, 2);
        if (!dropped) return;
        playDrop(dropped.row);
        setBoard(dropped.board);
        const win = checkWinner(dropped.board);
        if (win) {
          setWinLine(win.line);
          setResultType(win.winner === 1 ? "win" : "lose");
          setStage("result");
          return;
        }
        if (isBoardFull(dropped.board)) {
          setResultType("draw");
          setStage("result");
          return;
        }
        setTurn(1);
      } else if (selectedGame === "tictactoe") {
        const move = getBotMoveTTT(board, 2, 1);
        if (!move) return;
        const placed = placeMark(board, move[0], move[1], 2);
        if (!placed) return;
        playClick();
        setBoard(placed.board);
        const win = checkWinnerTTT(placed.board);
        if (win) {
          setWinLine(win.line);
          setResultType(win.winner === 1 ? "win" : "lose");
          setStage("result");
          return;
        }
        if (isBoardFullTTT(placed.board)) {
          setResultType("draw");
          setStage("result");
          return;
        }
        setTurn(1);
      } else if (selectedGame === "checkers") {
        const move = getBotMoveCheckers(checkersBoard, 2, 1);
        if (!move) return;
        playClick();
        const next = applyCheckersMove(checkersBoard, move);
        setCheckersBoard(next);
        const win = checkWinnerCheckers(next, 1);
        if (win) {
          setResultType(win.winner === 1 ? "win" : "lose");
          setStage("result");
          return;
        }
        setTurn(1);
      } else if (selectedGame === "battleship") {
        const [r, c] = getBotShot(shipsState.shotsOnHuman, shipsState.humanShips);
        const fired = fireAt(shipsState.shotsOnHuman, shipsState.humanShips, r, c);
        if (!fired) return;
        playClick();
        setShipsState({ ...shipsState, shotsOnHuman: fired.shotGrid });
        if (isFleetDestroyed(shipsState.humanShips, fired.shotGrid)) {
          setResultType("lose");
          setStage("result");
          return;
        }
        setTurn(1);
      } else if (selectedGame === "domino") {
        const tile = getBotMoveDomino(dominoState);
        if (!tile) return;
        const played = playDominoTile(dominoState, "bot", tile);
        if (!played) return;
        playClick();
        const resolved = resolveDominoAfterPlay(played, 2);
        setDominoState(resolved.state);
        if (resolved.result) {
          setResultType(resolved.result.winner === 1 ? "win" : resolved.result.winner === 2 ? "lose" : "draw");
          setStage("result");
          return;
        }
        setTurn(resolved.turn);
      }
    }, 750);
    return () => clearTimeout(id);
  }, [stage, turn, board, checkersBoard, shipsState, dominoState, selectedGame]);

  useEffect(() => {
    if (stage !== "result") return;
    if (resultType === "win") playMoney();
    else if (resultType === "lose") playLose();
    else if (resultType === "draw") playDraw();
  }, [stage, resultType]);

  const resultCopy = useMemo(() => {
    if (resultType === "win") return { big: t("play.result.win.big"), title: t("play.result.win.title"), sub: t("play.result.win.sub") };
    if (resultType === "lose") return { big: t("play.result.lose.big"), title: t("play.result.lose.title"), sub: t("play.result.lose.sub") };
    if (resultType === "draw") return { big: t("play.result.draw.big"), title: t("play.result.draw.title"), sub: t("play.result.draw.sub") };
    return { big: "", title: "", sub: "" };
  }, [resultType, t]);

  const resultColor = resultType === "win" ? "emerald" : resultType === "lose" ? "rose" : "yellow";
  const winnings = stake * 0.9;

  return (
    <Layout>
      <section className="relative overflow-hidden pt-12 pb-24">
        <GridBackground />

        {/* Full-bleed outcome flash */}
        <AnimatePresence>
          {stage === "result" && (
            <motion.div
              key="flash"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.5, 0] }}
              transition={{ duration: 1.1, times: [0, 0.25, 1] }}
              className={`pointer-events-none absolute inset-0 ${
                resultColor === "emerald"
                  ? "bg-[radial-gradient(ellipse_60%_50%_at_50%_30%,rgba(52,211,153,0.35),transparent)]"
                  : resultColor === "rose"
                    ? "bg-[radial-gradient(ellipse_60%_50%_at_50%_30%,rgba(244,63,94,0.3),transparent)]"
                    : "bg-[radial-gradient(ellipse_60%_50%_at_50%_30%,rgba(250,204,21,0.3),transparent)]"
              }`}
            />
          )}
        </AnimatePresence>

        {stage === "result" && resultType === "win" && <Confetti />}

        <div className="relative mx-auto max-w-4xl px-6">
          <div className="mb-10 text-center">
            <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
              {stage !== "select" && (
                <button
                  onClick={() => {
                    playClick();
                    setStage("select");
                  }}
                  className="glass flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-white/60 transition hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> {t("play.back.games")}
                </button>
              )}
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs uppercase tracking-[0.2em] text-white/60">
                <Gamepad2 className="h-3 w-3 text-[var(--neon-purple)]" /> {t("play.badge")}
              </div>
              <button
                onClick={toggleSound}
                aria-label={soundOn ? t("play.sound.on") : t("play.sound.off")}
                title={soundOn ? t("play.sound.on") : t("play.sound.off")}
                className="glass flex h-7 w-7 items-center justify-center rounded-full text-white/60 transition hover:text-white"
              >
                {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>
            </div>
            <h1 className="text-balance text-4xl font-extrabold tracking-tight md:text-6xl">
              <span className="text-silver">{t("play.title1")}</span> <span className="text-gradient">{t("play.title2")}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-white/60">{t("play.subtitle")}</p>
            <p className="mt-3 text-sm font-bold uppercase tracking-[0.15em] text-gradient">{t("play.tagline")}</p>
          </div>

          <AnimatePresence mode="wait">
            {stage === "select" && (
              <motion.div
                key="select"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="mx-auto max-w-3xl"
              >
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                  {GAMES.map((g, i) => (
                    <motion.button
                      key={g.id}
                      type="button"
                      disabled={!g.available}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06 }}
                      onClick={() => {
                        if (!g.available) return;
                        playClick();
                        // `g.id` cobre todos os ids do catálogo (a maioria "Em breve");
                        // o `return` acima já garante que só um `id` de `PlayableGameId`
                        // (os marcados `available: true`) chega até aqui.
                        setSelectedGame(g.id as PlayableGameId);
                        setStage("intro");
                      }}
                      className={`glass relative flex flex-col items-center gap-2 overflow-hidden rounded-2xl p-4 text-center transition sm:p-5 ${
                        g.available
                          ? "neon-border cursor-pointer hover:-translate-y-1 hover:border-[var(--neon-purple)]/70 hover:shadow-[0_0_24px_rgba(138,46,255,0.3)]"
                          : "cursor-not-allowed"
                      }`}
                    >
                      {!g.available && (
                        <>
                          {/* Darkens the colorful thumb underneath instead of graying it out. */}
                          <span aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-[#050811]/55" />
                          <span className="absolute right-2 top-2 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-black/50">
                            <Lock className="h-3.5 w-3.5 text-white/60" />
                          </span>
                        </>
                      )}
                      <g.Thumb className="h-20 w-20 sm:h-24 sm:w-24" />
                      <span className="text-sm font-semibold text-white">{t(g.titleKey)}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
                          g.available
                            ? "bg-emerald-400/15 text-emerald-400 ring-1 ring-emerald-400/30"
                            : "border border-white/10 bg-white/[0.03] text-white/40"
                        }`}
                      >
                        {g.available ? t("play.games.available") : t("play.games.soon")}
                      </span>
                    </motion.button>
                  ))}
                </div>
                <p className="mt-6 text-center text-xs text-white/40">{t("play.games.soon.title")}</p>
              </motion.div>
            )}

            {stage !== "select" && (
              <motion.div
                key="game-shell"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="glass neon-border mx-auto w-full max-w-xl rounded-3xl p-4 md:p-6"
              >
                {/* Persistent header across every in-game stage — keeps the box's shape
                    consistent from stake selection all the way to the result screen,
                    instead of each stage having its own wildly different-sized card. */}
                <div className="mb-4 flex items-center justify-between">
                  <PlayerChip
                    label={t("play.you")}
                    colorLabel={t("play.color.you")}
                    emoji="🧑‍🚀"
                    active={turn === 1 && stage === "playing"}
                    color="purple"
                  />
                  <div className="text-xs uppercase tracking-widest text-white/40">
                    {stage === "playing" ? (turn === 1 ? t("play.turn.you") : t("play.turn.bot")) : " "}
                  </div>
                  <PlayerChip
                    label={stage === "intro" || stage === "searching" ? "?" : opponent.name}
                    colorLabel={t("play.color.bot")}
                    emoji={stage === "intro" || stage === "searching" ? "❔" : opponent.emoji}
                    active={turn === 2 && stage === "playing"}
                    color="blue"
                    reverse
                  />
                </div>

                <AnimatePresence mode="wait">
                  {stage === "intro" && (
                    <motion.div
                      key="intro"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      // justify-between instead of a centered blob — spreads the header, the
                      // stake grid, and the CTA across the full box height instead of leaving
                      // big empty gaps above and below a small cluster of controls.
                      className="flex aspect-[7/6] w-full flex-col justify-between py-1"
                    >
                      <div className="text-center">
                        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--neon-purple)]/25 to-[var(--neon-blue)]/15 ring-1 ring-white/10">
                          <Coins className="h-7 w-7 text-[var(--neon-purple)]" />
                        </div>
                        <div className="text-xs uppercase tracking-widest text-white/50">{t("play.stake.label")}</div>
                        <p className="mt-1 text-xs text-white/35">{t("play.stake.sub")}</p>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        {STAKES.map((s) => (
                          <button
                            key={s}
                            onClick={() => {
                              setStake(s);
                              playClick();
                            }}
                            className={`flex flex-col items-center gap-1 rounded-2xl border py-3.5 transition sm:py-4 ${
                              stake === s
                                ? "border-[var(--neon-purple)] bg-[var(--neon-purple)]/15 shadow-[0_0_20px_rgba(138,46,255,0.25)]"
                                : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
                            }`}
                          >
                            <span className={`text-lg font-bold sm:text-xl ${stake === s ? "text-white" : "text-white/80"}`}>${s}</span>
                            <span className="text-[10px] text-white/40">
                              {t("play.stake.win.prefix")} ${(s * 0.9).toFixed(2)}
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="text-center">
                        <p className="mb-3 text-[11px] text-white/40">{t("play.stake.note")}</p>
                        <button onClick={beginSearch} className="btn-neon btn-neon-hover w-full">
                          <Search className="h-4 w-4" /> {t("play.find.cta")}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {stage === "searching" && (
                    <motion.div
                      key="searching"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex aspect-[7/6] w-full flex-col items-center justify-center text-center"
                    >
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                        className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--neon-purple)]/15 ring-1 ring-[var(--neon-purple)]/40"
                      >
                        <Search className="h-6 w-6 text-[var(--neon-purple)]" />
                      </motion.div>
                      <h2 className="mt-5 text-xl font-semibold">{t("play.searching.title")}</h2>
                      <p className="mt-1 text-sm text-white/50">{t("play.searching.sub")}</p>
                    </motion.div>
                  )}

                  {stage === "found" && (
                    <motion.div
                      key="found"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex aspect-[7/6] w-full flex-col items-center justify-center text-center"
                    >
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[var(--neon-purple)]/25 to-[var(--neon-blue)]/15 text-3xl ring-1 ring-white/10">
                        {opponent.emoji}
                      </div>
                      <h2 className="mt-4 text-xl font-semibold">{t("play.found.title")}</h2>
                      <div className="mt-1 text-lg text-gradient font-bold">{opponent.name}</div>
                      <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-widest text-white/50">
                        {t("play.found.tag")}
                      </div>
                      <button onClick={startMatch} className="btn-neon btn-neon-hover mt-6 w-full max-w-xs">
                        <Swords className="h-4 w-4" /> {t("play.start.cta")}
                      </button>
                    </motion.div>
                  )}

                  {(stage === "playing" || stage === "result") && (
                    <motion.div
                      key="playing"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="w-full"
                    >
                      {selectedGame === "connect4" ? (
                        <Connect4Board
                          board={board}
                          onDrop={handleDrop}
                          disabled={stage !== "playing"}
                          winningLine={winLine}
                          activePlayer={turn}
                        />
                      ) : selectedGame === "tictactoe" ? (
                        <TicTacToeBoard
                          board={board}
                          onPlay={handleCellClick}
                          disabled={stage !== "playing"}
                          winningLine={winLine}
                          activePlayer={turn}
                        />
                      ) : selectedGame === "checkers" ? (
                        <CheckersBoard
                          board={checkersBoard}
                          onMove={handleCheckersMove}
                          disabled={stage !== "playing"}
                          activePlayer={turn}
                        />
                      ) : selectedGame === "battleship" ? (
                        <BattleshipBoard
                          humanShips={shipsState.humanShips}
                          botShips={shipsState.botShips}
                          shotsOnHuman={shipsState.shotsOnHuman}
                          shotsOnBot={shipsState.shotsOnBot}
                          onFire={handleBattleshipFire}
                          disabled={stage !== "playing"}
                          activePlayer={turn}
                          enemyLabel={t("play.games.battleship.enemy")}
                          fleetLabel={t("play.games.battleship.fleet")}
                        />
                      ) : (
                        <DominoBoard
                          state={dominoState}
                          onPlay={handleDominoPlay}
                          disabled={stage !== "playing"}
                          activePlayer={turn}
                          botHandLabel={t("play.games.domino.bothand")}
                          boneyardLabel={t("play.games.domino.boneyard")}
                          chainEmptyHint={t("play.games.domino.empty")}
                        />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>

          {stage !== "result" && (
            <p className="mx-auto mt-8 max-w-lg text-center text-xs text-white/40">{t("play.demo.note")}</p>
          )}
        </div>
      </section>

      {/* Result popup — floating and draggable, not a full-screen modal: it opens centered
          for maximum impact, but has no dark backdrop, so the board stays fully visible and
          the player can drag the card aside to screenshot the winning board underneath.
          Rendered outside the animated game-shell tree on purpose: Framer Motion drives its
          transitions via CSS transform, and a `position: fixed` descendant of a transformed
          ancestor anchors to that ancestor instead of the viewport — this stays a direct
          child of Layout so "fixed" always means the real screen. */}
      <AnimatePresence>
        {stage === "result" && (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center px-6">
            <motion.div
              drag
              dragMomentum={false}
              dragElastic={0.12}
              whileDrag={{ scale: 1.03 }}
              initial={{ opacity: 0, y: 24, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 340, damping: 22 }}
              // Solid background on purpose (not the translucent "glass" utility) — the
              // popup floats freely over the colorful board now, so it needs to stay
              // fully opaque and readable no matter what's behind it.
              className={`pointer-events-auto w-full max-w-sm cursor-grab touch-none rounded-3xl border-2 bg-gradient-to-br from-[#161122] via-[#0e1420] to-[#0a1420] p-6 text-center active:cursor-grabbing md:p-8 ${
                resultColor === "emerald"
                  ? "border-emerald-400/50 shadow-[0_0_50px_rgba(52,211,153,0.35)]"
                  : resultColor === "rose"
                    ? "border-rose-400/50 shadow-[0_0_50px_rgba(244,63,94,0.3)]"
                    : "border-yellow-400/50 shadow-[0_0_50px_rgba(250,204,21,0.3)]"
              }`}
            >
              <GripHorizontal className="mx-auto mb-1 h-4 w-4 text-white/25" />
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 14, delay: 0.1 }}
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ring-1 ${
                  resultColor === "emerald"
                    ? "bg-emerald-400/15 ring-emerald-400/40"
                    : resultColor === "rose"
                      ? "bg-rose-400/15 ring-rose-400/40"
                      : "bg-yellow-400/10 ring-yellow-400/30"
                }`}
              >
                <Trophy
                  className={`h-7 w-7 ${
                    resultColor === "emerald" ? "text-emerald-400" : resultColor === "rose" ? "text-rose-400" : "text-yellow-300"
                  }`}
                />
              </motion.div>
              <h2
                className={`mt-4 text-3xl font-extrabold tracking-tight md:text-4xl ${
                  resultColor === "emerald" ? "text-emerald-400" : resultColor === "rose" ? "text-rose-400" : "text-yellow-300"
                }`}
              >
                {resultCopy.big}
              </h2>
              <p className="mt-1 text-sm text-white/60">{resultCopy.sub}</p>
              {resultType === "win" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.2 }}
                  className="mt-5"
                >
                  <div className="text-xs uppercase tracking-widest text-white/40">{t("play.reward.label")}</div>
                  <div className="mt-1 text-5xl font-extrabold text-emerald-400 drop-shadow-[0_0_28px_rgba(52,211,153,0.55)] md:text-6xl">
                    +${winnings.toFixed(2)}
                  </div>
                  <p className="mt-2 text-[11px] text-white/40">{t("play.reward.demo.note")}</p>
                </motion.div>
              )}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => {
                    playClick();
                    setStage("intro");
                  }}
                  className="btn-ghost btn-ghost-hover flex-1 text-sm"
                >
                  <RotateCcw className="h-4 w-4" /> {t("play.again.cta")}
                </button>
                <Link to="/genesis" className="btn-neon btn-neon-hover flex-1 text-sm">
                  <Flame className="h-4 w-4" /> {t("play.genesis.cta")}
                </Link>
              </div>
              <p className="mt-3 text-[10px] uppercase tracking-widest text-white/25">{t("play.result.drag.hint")}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Layout>
  );
}

function PlayerChip({
  label,
  colorLabel,
  emoji,
  active,
  color,
  reverse,
}: {
  label: string;
  colorLabel: string;
  emoji: string;
  active: boolean;
  color: "purple" | "blue";
  reverse?: boolean;
}) {
  const ring = color === "purple" ? "ring-[var(--neon-purple)]/60" : "ring-[var(--neon-blue)]/60";
  const glow = color === "purple" ? "shadow-[0_0_16px_rgba(138,46,255,0.45)]" : "shadow-[0_0_16px_rgba(0,178,255,0.45)]";
  const dot = color === "purple" ? "bg-gradient-to-br from-[var(--neon-purple)] to-fuchsia-500" : "bg-gradient-to-br from-[var(--neon-blue)] to-sky-300";
  return (
    <div className={`flex items-center gap-2 ${reverse ? "flex-row-reverse text-right" : ""}`}>
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.04] text-lg ring-1 transition ${
          active ? `${ring} ${glow}` : "ring-white/10"
        }`}
      >
        {emoji}
      </div>
      <div className={`flex flex-col ${reverse ? "items-end" : "items-start"}`}>
        <span className={`max-w-[8rem] truncate text-sm font-medium ${active ? "text-white" : "text-white/50"}`}>{label}</span>
        <span className={`flex items-center gap-1 text-[10px] uppercase tracking-wide text-white/40 ${reverse ? "flex-row-reverse" : ""}`}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
          {colorLabel}
        </span>
      </div>
    </div>
  );
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100,
        rotate: Math.random() * 360,
        delay: Math.random() * 0.4,
        duration: 1.6 + Math.random() * 0.8,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 6 + Math.random() * 6,
      })),
    [],
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: -20, x: `${p.x}vw`, opacity: 1, rotate: 0 }}
          animate={{ y: "70vh", opacity: 0, rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeIn" }}
          className="absolute top-0 block rounded-sm"
          style={{ width: p.size, height: p.size * 1.6, backgroundColor: p.color }}
        />
      ))}
    </div>
  );
}
