import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Play, Sparkles, Square, Volume2, Wrench } from 'lucide-react';
import { cloneBlocks, FLOOR_GAMES, TOY_FRIENDS } from '../data/curriculum';
import type { MbotHardwareDriver } from '../lib/mbotHardware';
import { playSimTone, speakUkAloud } from '../lib/soundAndSpeech';
import { TorchChaserGame } from './TorchChaserGame';
import type { BlockItem, ConnectionMode, FloorGameCard, LiveBotState, MbotCalibration } from '../types';

interface FloorGamesProps {
  completedFloorIds: string[];
  calibration: MbotCalibration;
  hardware: MbotHardwareDriver;
  connectionMode: ConnectionMode;
  botState: LiveBotState;
  bowlingBest: number;
  onUpdateBowlingBest: (pins: number) => void;
  onCompleteFloorGame: (card: FloorGameCard) => void;
  onOpenFreeLab: (starterBlocks?: BlockItem[]) => void;
  onOpenWiring: () => void;
}

export const FloorGames: React.FC<FloorGamesProps> = ({
  completedFloorIds,
  calibration,
  hardware,
  connectionMode,
  botState,
  bowlingBest,
  onUpdateBowlingBest,
  onCompleteFloorGame,
  onOpenFreeLab,
  onOpenWiring,
}) => {
  const [lastBowl, setLastBowl] = useState<number | null>(null);
  const [statuesState, setStatuesState] = useState<'idle' | 'dancing' | 'frozen'>('idle');
  const [statuesSeconds, setStatuesSeconds] = useState(0);
  const timerRef = useRef<number | null>(null);

  const stopStatuesParty = async () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setStatuesState('idle');
    if (connectionMode !== 'disconnected') {
      await hardware.stopAll();
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
        if (hardware.getMode() !== 'disconnected') {
          void hardware.stopAll();
        }
      }
    };
  }, [hardware]);

  const startStatuesParty = async () => {
    await stopStatuesParty();
    const duration = 4 + Math.floor(Math.random() * 5); // random 4..8 sec!
    setStatuesSeconds(duration);
    setStatuesState('dancing');
    const real = connectionMode !== 'disconnected';

    if (real) {
      await hardware.setLeds('both', { r: 34, g: 215, b: 85 });
      await hardware.setMotors(145, -145);
    }

    const partyNotes = [523, 587, 659, 784, 880, 784, 659];
    let tick = 0;
    timerRef.current = window.setInterval(async () => {
      tick += 1;
      const noteHz = partyNotes[tick % partyNotes.length];
      playSimTone(noteHz, 160, calibration.simAudio);
      if (real) {
        void hardware.playTone(noteHz, 140);
      }
      const left = duration - tick;
      setStatuesSeconds(Math.max(0, left));
      if (left <= 0) {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setStatuesState('frozen');
        playSimTone(220, 420, calibration.simAudio);
        if (real) {
          await hardware.setMotors(0, 0);
          await hardware.setLeds('both', { r: 245, g: 35, b: 35 });
          await hardware.playTone(220, 380);
        }
        speakUkAloud('Freeze! Do a silly dance if mBot is pointing at you!', calibration.voiceEnabled);
      }
    }, 850);
  };

  return (
    <div className="flex flex-col gap-4">
      <TorchChaserGame
        calibration={calibration}
        hardware={hardware}
        connectionMode={connectionMode}
        botState={botState}
        onOpenWiring={onOpenWiring}
      />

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
              Grab cups, cardboard tunnels, tape, and your real plushies—tap any card to load its starter code right into the Studio!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenFreeLab()}
          className="px-4 py-2.5 rounded-2xl bg-[#f3f0ff] hover:bg-[#e5deff] text-[#5643c7] font-extrabold text-xs flex items-center gap-1.5"
        >
          <Wrench className="w-4 h-4" />
          Open Blank Free Lab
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

                {/* Interactive Bowling Pin Scoreboard */}
                {game.id === 'fg-bowling' && (
                  <div className="rounded-2xl bg-[#fff8eb] border-2 border-[#f8cc71] p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-black text-[#92400e]">
                        🎳 How many cups fell?
                      </span>
                      <span className="text-[11px] font-black text-[#7c68d8]">
                        Best: {bowlingBest}/6 🏆
                      </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {[0, 1, 2, 3, 4, 5, 6].map((pins) => (
                        <button
                          key={pins}
                          type="button"
                          onClick={() => {
                            setLastBowl(pins);
                            onUpdateBowlingBest(pins);
                            if (pins === 6) {
                              confetti({ particleCount: 70, spread: 70, origin: { y: 0.7 } });
                              speakUkAloud(
                                `STRIKE! Six out of six cups bowled down, ${calibration.commanderName}!`,
                                calibration.voiceEnabled
                              );
                            } else {
                              playSimTone(440 + pins * 65, 110, calibration.simAudio);
                            }
                          }}
                          className={`py-1.5 rounded-xl text-xs font-black border transition ${
                            lastBowl === pins
                              ? 'bg-[#f46b87] text-white border-[#db4969]'
                              : 'bg-white text-[#25304a] border-[#e8d7b7] hover:border-[#f46b87]'
                          }`}
                        >
                          {pins === 6 ? '6🔥' : pins}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Interactive Musical Statues Party Runner */}
                {game.id === 'fg-musical-statues' && (
                  <div
                    className={`rounded-2xl border-2 p-3 flex items-center justify-between gap-2 flex-wrap transition ${
                      statuesState === 'frozen'
                        ? 'bg-[#ffe4e8] border-[#ef4444]'
                        : statuesState === 'dancing'
                          ? 'bg-[#e6faf3] border-[#22c55e]'
                          : 'bg-[#f3f0ff] border-[#c4b5fd]'
                    }`}
                  >
                    <div className="text-xs font-black text-[#25304a]">
                      {statuesState === 'frozen'
                        ? '🔴 FREEZE! Who is mBot pointing at?!'
                        : statuesState === 'dancing'
                          ? `🟢 DANCE! Spinning... (${statuesSeconds}s)`
                          : '🕺 Live Musical Statues Party Runner'}
                    </div>
                    {statuesState === 'dancing' ? (
                      <button
                        type="button"
                        onClick={stopStatuesParty}
                        className="px-3 py-1.5 rounded-xl bg-[#ef4444] text-white text-xs font-black flex items-center gap-1"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" /> Stop
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={startStatuesParty}
                        className="px-3 py-1.5 rounded-xl bg-[#7c68d8] hover:bg-[#6954c9] text-white text-xs font-black flex items-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {statuesState === 'frozen' ? 'Spin Again!' : 'Start Party Spin!'}
                      </button>
                    )}
                  </div>
                )}

                <div className="rounded-xl bg-[#f3f0ff] px-3 py-2 text-[11px] font-extrabold text-[#5643c7] flex items-center justify-between gap-2 flex-wrap">
                  <span>💡 {game.codingIdea}</span>
                  {game.starterBlocks && (
                    <button
                      type="button"
                      onClick={() => onOpenFreeLab(cloneBlocks(game.starterBlocks!))}
                      className="px-2.5 py-1 rounded-lg bg-[#7c68d8] hover:bg-[#6954c9] text-white text-[11px] font-black shrink-0"
                    >
                      🚀 Load Code in Studio →
                    </button>
                  )}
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
