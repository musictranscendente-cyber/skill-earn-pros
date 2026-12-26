import { motion } from "framer-motion";
import { SIZE, isShipSunk, type ShipGrid, type ShotGrid } from "@/lib/battleship";

function cellKey(r: number, c: number) {
  return `${r}-${c}`;
}

/** Grade "Águas Inimigas" — onde você clica pra atirar. Os navios do bot ficam
 *  escondidos: só mostra água (erro) ou acerto/afundado depois que você atira ali. */
function EnemyWatersGrid({
  botShips,
  shotsOnBot,
  onFire,
  canFire,
}: {
  botShips: ShipGrid;
  shotsOnBot: ShotGrid;
  onFire: (r: number, c: number) => void;
  canFire: boolean;
}) {
  return (
    <div className="grid grid-cols-7 gap-0.5 overflow-hidden rounded-xl ring-1 ring-white/10 sm:gap-1">
      {Array.from({ length: SIZE }).map((_, r) =>
        Array.from({ length: SIZE }).map((__, c) => {
          const mark = shotsOnBot[r][c];
          const sunk = mark === 2 && isShipSunk(botShips, shotsOnBot, botShips[r][c]);
          const clickable = canFire && mark === 0;
          return (
            <button
              key={cellKey(r, c)}
              type="button"
              disabled={!clickable}
              onClick={() => onFire(r, c)}
              aria-label={`Atirar na linha ${r + 1}, coluna ${c + 1}`}
              className={`relative flex aspect-square items-center justify-center rounded-sm transition ${
                clickable ? "cursor-pointer bg-[var(--neon-blue)]/10 hover:bg-[var(--neon-blue)]/25" : "cursor-default bg-[#050811]"
              }`}
            >
              {mark === 1 && <span className="h-1.5 w-1.5 rounded-full bg-white/30 sm:h-2 sm:w-2" />}
              {mark === 2 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 24 }}
                  className={`text-base font-extrabold sm:text-lg ${sunk ? "text-rose-400" : "text-amber-300"}`}
                >
                  ×
                </motion.span>
              )}
            </button>
          );
        }),
      )}
    </div>
  );
}

/** Grade "Sua Frota" — mostra onde seus navios estão e os tiros que o bot já deu em
 *  você. Só exibição, não é clicável. */
function OwnFleetGrid({ humanShips, shotsOnHuman }: { humanShips: ShipGrid; shotsOnHuman: ShotGrid }) {
  return (
    <div className="grid grid-cols-7 gap-0.5 overflow-hidden rounded-xl ring-1 ring-white/10 sm:gap-1">
      {Array.from({ length: SIZE }).map((_, r) =>
        Array.from({ length: SIZE }).map((__, c) => {
          const hasShip = humanShips[r][c] !== 0;
          const mark = shotsOnHuman[r][c];
          const sunk = mark === 2 && hasShip && isShipSunk(humanShips, shotsOnHuman, humanShips[r][c]);
          return (
            <div
              key={cellKey(r, c)}
              className={`relative flex aspect-square items-center justify-center rounded-sm ${
                hasShip ? "bg-[var(--neon-purple)]/25" : "bg-[#050811]"
              }`}
            >
              {mark === 1 && <span className="h-1.5 w-1.5 rounded-full bg-white/30 sm:h-2 sm:w-2" />}
              {mark === 2 && <span className={`text-base font-extrabold sm:text-lg ${sunk ? "text-rose-400" : "text-amber-300"}`}>×</span>}
            </div>
          );
        }),
      )}
    </div>
  );
}

export function BattleshipBoard({
  humanShips,
  botShips,
  shotsOnHuman,
  shotsOnBot,
  onFire,
  disabled,
  activePlayer,
  enemyLabel,
  fleetLabel,
}: {
  humanShips: ShipGrid;
  botShips: ShipGrid;
  shotsOnHuman: ShotGrid;
  shotsOnBot: ShotGrid;
  onFire: (r: number, c: number) => void;
  disabled: boolean;
  /** 1 enquanto é a sua vez de atirar. */
  activePlayer: 1 | 2;
  enemyLabel: string;
  fleetLabel: string;
}) {
  const canFire = !disabled && activePlayer === 1;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <div>
        <div className="mb-1.5 text-center text-[11px] uppercase tracking-widest text-white/40">{enemyLabel}</div>
        <EnemyWatersGrid botShips={botShips} shotsOnBot={shotsOnBot} onFire={onFire} canFire={canFire} />
      </div>
      <div>
        <div className="mb-1.5 text-center text-[11px] uppercase tracking-widest text-white/40">{fleetLabel}</div>
        <OwnFleetGrid humanShips={humanShips} shotsOnHuman={shotsOnHuman} />
      </div>
    </div>
  );
}
