import React from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Sparkles, Volume2, Wrench } from 'lucide-react';
import { FLOOR_GAMES, TOY_FRIENDS } from '../data/curriculum';
import { speakUkAloud } from '../lib/soundAndSpeech';
import type { FloorGameCard, MbotCalibration } from '../types';

interface FloorGamesProps {
  completedFloorIds: string[];
  calibration: MbotCalibration;
  onCompleteFloorGame: (card: FloorGameCard) => void;
  onOpenFreeLab: () => void;
}

export const FloorGames: React.FC<FloorGamesProps> = ({
  completedFloorIds,
  calibration,
  onCompleteFloorGame,
  onOpenFreeLab,
}) => {
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3.5">
          <img
            src="./toys/lamby.gif"
            alt="Lamby"
            className="w-16 h-16 rounded-2xl bg-[#e6faf3] p-1 border border-[#a9dfc5]"
          />
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#158062]">
              Real-World Family Playtime
            </span>
            <h2 className="text-xl font-black text-[#25304a]">
              🧸 Living-Room Floor Challenge Cards
            </h2>
            <p className="text-xs font-bold text-[#6d7891] mt-0.5">
              Grab cups, cardboard tunnels, tape, and your real plushies for hands-on robotics games off the screen!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenFreeLab}
          className="px-4 py-2.5 rounded-2xl bg-[#f3f0ff] hover:bg-[#e5deff] text-[#5643c7] font-extrabold text-xs flex items-center gap-1.5"
        >
          <Wrench className="w-4 h-4" />
          Open Free Lab to Build Code
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FLOOR_GAMES.map((game) => {
          const friend = TOY_FRIENDS[game.host];
          const done = completedFloorIds.includes(game.id);

          return (
            <div
              key={game.id}
              className={`rounded-3xl border-2 p-5 shadow-sm flex flex-col justify-between gap-4 ${
                done ? 'bg-[#f4fdf9] border-[#6ee7b7]' : 'bg-white border-[#eee6dc]'
              }`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl">{game.icon}</span>
                    <div>
                      <span
                        className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: friend.color }}
                      >
                        {friend.emoji} {friend.name}&apos;s Floor Game
                      </span>
                      <h3 className="font-black text-base text-[#25304a] mt-0.5">
                        {game.title}
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      speakUkAloud(
                        `${game.title}. You will need: ${game.itemsNeeded.join(', ')}. ${game.steps.join(' ')}`,
                        true
                      )
                    }
                    className="p-2 rounded-full bg-[#fbf8f4] border border-[#e5dcd2] text-[#7c68d8]"
                    title="Read Challenge Aloud"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-2xl bg-[#fbf8f4] border border-[#ebe2d8] px-3 py-2 text-xs font-bold text-[#25304a]">
                  <span className="font-black text-[#7c68d8]">🧺 Grab: </span>
                  {game.itemsNeeded.join(' • ')}
                </div>

                <ol className="list-decimal pl-5 flex flex-col gap-1 text-xs font-bold text-[#3b4764] leading-relaxed">
                  {game.steps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>

                <div className="rounded-xl bg-[#f3f0ff] px-3 py-2 text-[11px] font-extrabold text-[#5643c7]">
                  💡 Code Recipe: {game.codingIdea}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-black/5">
                <span className="text-xs font-black text-[#92400e] bg-[#fff4db] px-2.5 py-1 rounded-full">
                  ⭐ +{game.starsReward} Stars
                </span>

                {done ? (
                  <span className="px-3.5 py-2 rounded-2xl bg-[#d1fae5] text-[#065f46] text-xs font-black flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Trophy Claimed!
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteFloorGame(game);
                      confetti({ particleCount: 70, spread: 65, origin: { y: 0.7 } });
                      speakUkAloud(
                        `Brilliant living-room teamwork, ${calibration.commanderName}! ${friend.cheer}`,
                        calibration.voiceEnabled
                      );
                    }}
                    className="px-4 py-2 rounded-2xl bg-[#158062] hover:bg-[#116950] text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    We Did It! Claim +{game.starsReward}⭐
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
