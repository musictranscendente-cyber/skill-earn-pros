import { motion } from "framer-motion";
import { getPlayableTiles, type DominoState, type Tile } from "@/lib/domino";

/** Uma peça de dominó: duas metades lado a lado, cada uma com o número de pips (em
 *  vez de bolinhas de pip de verdade — simplificação deliberada pra manter o
 *  componente pequeno e sem bugs de layout, o valor continua claro do mesmo jeito). */
function DominoTile({
  tile,
  highlighted,
  faceDown,
  small,
}: {
  tile: Tile;
  highlighted?: boolean;
  faceDown?: boolean;
  small?: boolean;
}) {
  const size = small ? "h-10 w-7 text-xs sm:h-12 sm:w-8 sm:text-sm" : "h-14 w-10 text-base sm:h-16 sm:w-11 sm:text-lg";
  if (faceDown) {
    return (
      <div className={`flex shrink-0 flex-col overflow-hidden rounded-md ring-1 ring-white/15 ${size} bg-gradient-to-br from-white/10 to-white/5`} />
    );
  }
  return (
    <div
      className={`flex shrink-0 flex-col overflow-hidden rounded-md bg-[#050811] font-bold text-white ring-1 ${size} ${
        highlighted ? "ring-2 ring-[var(--neon-purple)] shadow-[0_0_14px_rgba(138,46,255,0.4)]" : "ring-white/15"
      }`}
    >
      <span className="flex flex-1 items-center justify-center border-b border-white/10">{tile[0]}</span>
      <span className="flex flex-1 items-center justify-center">{tile[1]}</span>
    </div>
  );
}

export function DominoBoard({
  state,
  onPlay,
  disabled,
  activePlayer,
  botHandLabel,
  boneyardLabel,
  chainEmptyHint,
}: {
  state: DominoState;
  onPlay: (tile: Tile) => void;
  disabled: boolean;
  /** 1 enquanto é a sua vez. */
  activePlayer: 1 | 2;
  botHandLabel: string;
  boneyardLabel: string;
  chainEmptyHint: string;
}) {
  const canPlay = !disabled && activePlayer === 1;
  const playable = getPlayableTiles(state.humanHand, state);
  const isPlayable = (t: Tile) => playable.some(([a, b]) => a === t[0] && b === t[1]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-white/40">
        <span>{botHandLabel.replace("{n}", String(state.botHand.length))}</span>
        <span>{boneyardLabel.replace("{n}", String(state.boneyard.length))}</span>
      </div>

      <div className="flex min-h-[4.5rem] items-center gap-1.5 overflow-x-auto rounded-xl bg-white/[0.03] p-2.5 ring-1 ring-white/10 sm:gap-2">
        {state.chain.length === 0 ? (
          <span className="mx-auto text-xs text-white/35">{chainEmptyHint}</span>
        ) : (
          state.chain.map((t, i) => (
            <motion.div key={i} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <DominoTile tile={t} small />
            </motion.div>
          ))
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
        {state.humanHand.map((t, i) => {
          const ok = canPlay && isPlayable(t);
          return (
            <button
              key={i}
              type="button"
              disabled={!ok}
              onClick={() => onPlay(t)}
              className={`transition ${ok ? "cursor-pointer hover:-translate-y-1" : "cursor-default opacity-50"}`}
            >
              <DominoTile tile={t} highlighted={ok} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
