import { useState } from "react";
import { motion } from "framer-motion";
import { SIZE, isDark, ownerOf, isKing, getPieceMoves, findMove, type Board as BoardType } from "@/lib/checkers";

export function CheckersBoard({
  board,
  onMove,
  disabled,
  activePlayer,
}: {
  board: BoardType;
  onMove: (fromR: number, fromC: number, toR: number, toC: number) => void;
  disabled: boolean;
  /** 1 enquanto é a sua vez. */
  activePlayer: 1 | 2;
}) {
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const canPlay = !disabled && activePlayer === 1;
  const legalMoves = selected ? getPieceMoves(board, selected[0], selected[1]) : [];

  function handleClick(r: number, c: number) {
    if (!canPlay) return;
    const cell = board[r][c];
    if (selected) {
      const move = findMove(legalMoves, r, c);
      if (move) {
        onMove(selected[0], selected[1], r, c);
        setSelected(null);
        return;
      }
      if (ownerOf(cell) === 1) {
        setSelected([r, c]);
        return;
      }
      setSelected(null);
      return;
    }
    if (ownerOf(cell) === 1) setSelected([r, c]);
  }

  return (
    // Sem borda/fundo próprios — renderiza dentro do game-shell compartilhado de
    // play.tsx, igual aos outros tabuleiros do hub.
    <div className="mx-auto w-full max-w-sm">
      <div className="grid grid-cols-8 gap-0.5 overflow-hidden rounded-xl ring-1 ring-white/10 sm:gap-1">
        {Array.from({ length: SIZE }).map((_, r) =>
          Array.from({ length: SIZE }).map((__, c) => {
            const dark = isDark(r, c);
            const cell = board[r][c];
            const owner = ownerOf(cell);
            const isSelected = selected?.[0] === r && selected?.[1] === c;
            const isDestination = !!findMove(legalMoves, r, c);
            const clickable = dark && canPlay && (owner === 1 || isDestination);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={!clickable}
                onClick={() => handleClick(r, c)}
                aria-label={`Linha ${r + 1}, coluna ${c + 1}`}
                className={`relative flex aspect-square items-center justify-center transition ${
                  dark ? "bg-[#050811]" : "bg-white/[0.03]"
                } ${isSelected ? "ring-2 ring-inset ring-white/70" : ""} ${
                  clickable ? "cursor-pointer" : "cursor-default"
                }`}
              >
                {isDestination && (
                  <span
                    aria-hidden
                    className="absolute h-2.5 w-2.5 rounded-full bg-emerald-400/70 shadow-[0_0_8px_rgba(52,211,153,0.6)] sm:h-3 sm:w-3"
                  />
                )}
                {owner !== 0 && (
                  <motion.div
                    layoutId={`checker-${r}-${c}`}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 480, damping: 26 }}
                    className={`relative flex h-[76%] w-[76%] items-center justify-center rounded-full ${
                      owner === 1
                        ? "bg-gradient-to-br from-[var(--neon-purple)] to-fuchsia-500"
                        : "bg-gradient-to-br from-[var(--neon-blue)] to-sky-300"
                    } ${isSelected ? "shadow-[0_0_14px_4px_rgba(255,255,255,0.5)]" : "shadow-[0_0_8px_rgba(0,0,0,0.45)]"}`}
                  >
                    {isKing(cell) && <span className="text-xs font-extrabold text-white sm:text-sm">♛</span>}
                  </motion.div>
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
