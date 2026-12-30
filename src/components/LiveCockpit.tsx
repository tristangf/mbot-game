import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Circle,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import { makeBlockId } from '../data/curriculum';
import type { MbotHardwareDriver } from '../lib/mbotHardware';
import { DEFAULT_SENSOR_THRESHOLDS, hexToRgb, LED_PALETTE, speedToPwm } from '../lib/programRunner';
import { SensorTunerPanel } from './SensorTunerPanel';
import {
  JUKEBOX_SONGS,
  NOTE_FREQUENCIES,
  playSimTone,
  SFX_SEQUENCES,
} from '../lib/soundAndSpeech';
import type {
  BlockItem,
  ConnectionMode,
  LiveBotState,
  MbotCalibration,
  SfxKind,
  SongKind,
  SpeedPreset,
} from '../types';

interface LiveCockpitProps {
  calibration: MbotCalibration;
  onUpdateCalibration: (patch: Partial<MbotCalibration>) => void;
  hardware: MbotHardwareDriver;
  connectionMode: ConnectionMode;
  botState: LiveBotState;
  setBotState: React.Dispatch<React.SetStateAction<LiveBotState>>;
  onOpenConnectModal: () => void;
  onSendSongToStudio: (blocks: BlockItem[]) => void;
}

export const LiveCockpit: React.FC<LiveCockpitProps> = ({
  calibration,
  onUpdateCalibration,
  hardware,
  connectionMode,
  botState,
  setBotState,
  onOpenConnectModal,
  onSendSongToStudio,
}) => {
  const [showTuner, setShowTuner] = useState(false);
  const soundThreshold = calibration.soundThreshold ?? DEFAULT_SENSOR_THRESHOLDS.soundThreshold;
  const lightThreshold = calibration.lightThreshold ?? DEFAULT_SENSOR_THRESHOLDS.lightThreshold;
  const ultrasonicThresholdCm =
    calibration.ultrasonicThresholdCm ?? DEFAULT_SENSOR_THRESHOLDS.ultrasonicThresholdCm;
  const [speed, setSpeed] = useState<SpeedPreset>('normal');
  const [activeDir, setActiveDir] = useState<string | null>(null);
  const [isRecordingSong, setIsRecordingSong] = useState(false);
  const [recordedNotes, setRecordedNotes] = useState<string[]>([]);
  const [replayingCustom, setReplayingCustom] = useState(false);

  // Obstacle Course Stopwatch
  const [stopwatchMs, setStopwatchMs] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [bestLapMs, setBestLapMs] = useState<number | null>(null);
  const timerStartRef = useRef<number>(0);

  useEffect(() => {
    if (!timerRunning) return;
    timerStartRef.current = performance.now() - stopwatchMs;
    const id = window.setInterval(() => {
      setStopwatchMs(Math.floor(performance.now() - timerStartRef.current));
    }, 60);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerRunning]);

  const driveStart = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right') => {
      const pwm = speedToPwm(speed);
      let l = 0;
      let r = 0;
      if (dir === 'up') {
        l = pwm;
        r = pwm;
      } else if (dir === 'down') {
        l = -pwm;
        r = -pwm;
      } else if (dir === 'left') {
        l = -pwm;
        r = pwm;
      } else if (dir === 'right') {
        l = pwm;
        r = -pwm;
      }
      setActiveDir(dir);
      setBotState((prev) => ({ ...prev, leftSpeed: l, rightSpeed: r }));
      if (connectionMode !== 'disconnected') {
        void hardware.setMotors(l, r);
      }
    },
    [speed, connectionMode, hardware, setBotState]
  );

  const driveStop = useCallback(() => {
    setActiveDir(null);
    setBotState((prev) => ({ ...prev, leftSpeed: 0, rightSpeed: 0 }));
    if (connectionMode !== 'disconnected') {
      void hardware.setMotors(0, 0);
    }
  }, [connectionMode, hardware, setBotState]);

  // Keyboard Arrow / WASD driving support for Chromebook keyboard!
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        driveStart('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        driveStart('down');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        driveStart('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        driveStart('right');
      } else if (e.key === ' ') {
        e.preventDefault();
        driveStop();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (
        [
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'w',
          'a',
          's',
          'd',
          'W',
          'A',
          'S',
          'D',
        ].includes(e.key)
      ) {
        driveStop();
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [driveStart, driveStop]);

  const triggerPianoNote = async (noteKey: string) => {
    const info = NOTE_FREQUENCIES[noteKey];
    if (!info) return;
    if (isRecordingSong) {
      setRecordedNotes((prev) => [...prev.slice(-23), noteKey]);
    }
    const rgb = hexToRgb(info.color);
    playSimTone(info.hz, 260, calibration.simAudio);
    setBotState((prev) => ({ ...prev, leftLed: rgb, rightLed: rgb, buzzerHz: info.hz }));
    if (connectionMode !== 'disconnected') {
      void hardware.setLeds('both', rgb);
      void hardware.playTone(info.hz, 260);
    }
    window.setTimeout(() => {
      setBotState((prev) => ({ ...prev, buzzerHz: 0 }));
    }, 270);
  };

  const [playingSong, setPlayingSong] = useState<SongKind | null>(null);

  const triggerJukeboxSong = async (songKey: SongKind) => {
    if (playingSong) return;
    const song = JUKEBOX_SONGS[songKey];
    if (!song) return;
    setPlayingSong(songKey);
    try {
      for (const step of song.notes) {
        if (step.ledHex) {
          const rgb = hexToRgb(step.ledHex);
          setBotState((prev) => ({ ...prev, leftLed: rgb, rightLed: rgb }));
          if (connectionMode !== 'disconnected') {
            void hardware.setLeds('both', rgb);
          }
        }
        playSimTone(step.hz, step.ms, calibration.simAudio);
        if (connectionMode !== 'disconnected') {
          void hardware.playTone(step.hz, step.ms);
        }
        await new Promise((r) => window.setTimeout(r, step.ms + 35));
      }
    } finally {
      setPlayingSong(null);
    }
  };

  const triggerSfx = async (key: SfxKind) => {
    const seq = SFX_SEQUENCES[key];
    if (!seq) return;
    for (const n of seq.notes) {
      playSimTone(n.hz, n.ms, calibration.simAudio);
      if (connectionMode !== 'disconnected') {
        void hardware.playTone(n.hz, n.ms);
      }
      await new Promise((r) => window.setTimeout(r, n.ms + 25));
    }
  };

  const triggerLed = (side: 'both' | 'left' | 'right', hex: string) => {
    const rgb = hexToRgb(hex);
    setBotState((prev) => ({
      ...prev,
      leftLed: side === 'both' || side === 'left' ? rgb : prev.leftLed,
      rightLed: side === 'both' || side === 'right' ? rgb : prev.rightLed,
    }));
    if (connectionMode !== 'disconnected') {
      void hardware.setLeds(side, rgb);
    }
  };

  const formatTime = (ms: number) => {
    const totalSec = ms / 1000;
    const mins = Math.floor(totalSec / 60);
    const secs = (totalSec % 60).toFixed(1).padStart(4, '0');
    return `${mins}:${secs}`;
  };

  const leftLineBlack = botState.lineValue === 0 || botState.lineValue === 1;
  const rightLineBlack = botState.lineValue === 0 || botState.lineValue === 2;

  return (
    <div className="flex flex-col gap-4">
      {/* Connection Prompt Banner if offline */}
      {connectionMode === 'disconnected' && (
        <div className="rounded-3xl bg-[#f3f0ff] border-2 border-[#c4b5fd] p-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <img
              src="./toys/enid.gif"
              alt="Enid"
              className="w-12 h-12 rounded-2xl bg-white p-1 border border-[#d6cdfa]"
            />
            <div>
              <h3 className="font-black text-sm text-[#25304a]">
                Ready to drive real {calibration.botName}, {calibration.commanderName}?
              </h3>
              <p className="text-xs font-bold text-[#6d7891]">
                Connect via Bluetooth or USB Cable to steer around Chicky, Enid, Octy, and Lamby on the real floor! (Chromebook Arrow keys work too!)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenConnectModal}
            className="px-4 py-2 rounded-2xl bg-[#7c68d8] hover:bg-[#6954c9] text-white font-extrabold text-xs shadow-xs"
          >
            🔌 Connect {calibration.botName}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Drive Pad Card (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm flex flex-col items-center justify-between gap-4">
          <div className="w-full flex items-center justify-between gap-2">
            <h3 className="font-black text-base text-[#25304a]">🕹️ Pilot Drive Pad</h3>
            <div className="flex items-center gap-1 bg-[#f8f5f0] p-1 rounded-full border border-[#e8dfd5]">
              {(['gentle', 'normal', 'turbo'] as SpeedPreset[]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeed(sp)}
                  className={`px-2.5 py-1 rounded-full text-xs font-extrabold capitalize transition ${
                    speed === sp ? 'bg-[#7c68d8] text-white' : 'text-[#6d7891]'
                  }`}
                >
                  {sp === 'gentle' ? '🐢 Slow' : sp === 'normal' ? '🚗 Med' : '🚀 Fast'}
                </button>
              ))}
            </div>
          </div>

          {/* Chunky Touch & Mouse D-Pad */}
          <div className="grid grid-cols-3 gap-2.5 w-60 my-1">
            <div />
            <button
              type="button"
              onPointerDown={() => driveStart('up')}
              onPointerUp={driveStop}
              onPointerLeave={driveStop}
              className={`h-18 rounded-2xl border-2 font-black flex flex-col items-center justify-center transition ${
                activeDir === 'up'
                  ? 'bg-[#7c68d8] text-white border-[#5643c7] scale-95'
                  : 'bg-[#f3f0ff] text-[#5643c7] border-[#c4b5fd] hover:bg-[#e7e1ff]'
              }`}
            >
              <ArrowUp className="w-7 h-7" />
              <span className="text-[10px]">FWD</span>
            </button>
            <div />

            <button
              type="button"
              onPointerDown={() => driveStart('left')}
              onPointerUp={driveStop}
              onPointerLeave={driveStop}
              className={`h-18 rounded-2xl border-2 font-black flex flex-col items-center justify-center transition ${
                activeDir === 'left'
                  ? 'bg-[#7c68d8] text-white border-[#5643c7] scale-95'
                  : 'bg-[#f3f0ff] text-[#5643c7] border-[#c4b5fd] hover:bg-[#e7e1ff]'
              }`}
            >
              <ArrowLeft className="w-7 h-7" />
              <span className="text-[10px]">LEFT</span>
            </button>

            <button
              type="button"
              onClick={driveStop}
              className="h-18 rounded-2xl border-2 border-[#fca5a5] bg-[#ffe4e6] text-[#e11d48] font-black text-xs flex flex-col items-center justify-center hover:bg-[#fecdd3]"
            >
              <Square className="w-5 h-5 fill-current" />
              <span>STOP</span>
            </button>

            <button
              type="button"
              onPointerDown={() => driveStart('right')}
              onPointerUp={driveStop}
              onPointerLeave={driveStop}
              className={`h-18 rounded-2xl border-2 font-black flex flex-col items-center justify-center transition ${
                activeDir === 'right'
                  ? 'bg-[#7c68d8] text-white border-[#5643c7] scale-95'
                  : 'bg-[#f3f0ff] text-[#5643c7] border-[#c4b5fd] hover:bg-[#e7e1ff]'
              }`}
            >
              <ArrowRight className="w-7 h-7" />
              <span className="text-[10px]">RIGHT</span>
            </button>

            <div />
            <button
              type="button"
              onPointerDown={() => driveStart('down')}
              onPointerUp={driveStop}
              onPointerLeave={driveStop}
              className={`h-18 rounded-2xl border-2 font-black flex flex-col items-center justify-center transition ${
                activeDir === 'down'
                  ? 'bg-[#7c68d8] text-white border-[#5643c7] scale-95'
                  : 'bg-[#f3f0ff] text-[#5643c7] border-[#c4b5fd] hover:bg-[#e7e1ff]'
              }`}
            >
              <ArrowDown className="w-7 h-7" />
              <span className="text-[10px]">BACK</span>
            </button>
            <div />
          </div>

          <p className="text-xs font-bold text-[#6d7891] text-center">
            Tip: Hold down buttons (or Chromebook Arrow Keys ↑ ↓ ← →) to steer!
          </p>
        </div>

        {/* Live Sensor Dashboard + Floor Obstacle Stopwatch (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Live Sensors Trio */}
          <div className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
              <h3 className="font-black text-base text-[#25304a]">📡 Live Robot Super-Senses</h3>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowTuner((s) => !s)}
                  className={`text-xs font-extrabold px-2.5 py-1 rounded-full border flex items-center gap-1 transition ${
                    showTuner
                      ? 'bg-[#7c68d8] text-white border-[#7c68d8]'
                      : 'bg-[#f3f0ff] text-[#5643c7] border-[#c4b5fd] hover:bg-[#e5deff]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {showTuner ? 'Hide Sensitivity Tuner' : 'Tune Sensitivity'}
                </button>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#e6faf3] text-[#158062]">
                  {connectionMode !== 'disconnected'
                    ? '🟢 Reading Real mBot'
                    : '🟣 Demo Mode (Connect mBot for live readings)'}
                </span>
              </div>
            </div>

            {showTuner && (
              <div className="mb-3">
                <SensorTunerPanel
                  calibration={calibration}
                  botState={botState}
                  isConnectedHardware={connectionMode !== 'disconnected'}
                  onUpdateCalibration={onUpdateCalibration}
                  compact
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {/* Ultrasonic */}
              <div className="rounded-2xl bg-[#f3fbf9] border border-[#b9ebe0] p-3.5">
                <div className="text-xs font-extrabold text-[#158062]">👀 Ultrasonic Eyes</div>
                <div className="text-2xl font-black text-[#25304a] mt-1">
                  {botState.ultrasonicCm.toFixed(0)} <span className="text-sm">cm</span>
                </div>
                <div className="w-full h-2.5 bg-white rounded-full overflow-hidden mt-2 border border-[#b9ebe0]">
                  <div
                    className={`h-full transition-all ${
                      botState.ultrasonicCm <= ultrasonicThresholdCm ? 'bg-[#f46b87]' : 'bg-[#14b8a6]'
                    }`}
                    style={{
                      width: `${Math.min(100, (botState.ultrasonicCm / 150) * 100)}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] font-bold text-[#6d7891] mt-1">
                  {botState.ultrasonicCm <= ultrasonicThresholdCm
                    ? `⚠️ Toy or wall close (≤${ultrasonicThresholdCm}cm)!`
                    : `Path clear (trigger ≤${ultrasonicThresholdCm}cm)`}
                </div>
              </div>

              {/* Line Follower */}
              <div className="rounded-2xl bg-[#f7f5ff] border border-[#dcd4ff] p-3.5">
                <div className="text-xs font-extrabold text-[#5643c7]">⬛ Floor Line Eyes</div>
                <div className="flex items-center gap-3 mt-2.5">
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black ${
                        leftLineBlack
                          ? 'bg-[#18181b] text-white border-[#7c68d8]'
                          : 'bg-white text-[#25304a] border-[#cbd5e1]'
                      }`}
                    >
                      L
                    </div>
                    <span className="text-[10px] font-bold">
                      {leftLineBlack ? 'Black' : 'Light'}
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black ${
                        rightLineBlack
                          ? 'bg-[#18181b] text-white border-[#7c68d8]'
                          : 'bg-white text-[#25304a] border-[#cbd5e1]'
                      }`}
                    >
                      R
                    </div>
                    <span className="text-[10px] font-bold">
                      {rightLineBlack ? 'Black' : 'Light'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Light Sensor & Button */}
              <div className="rounded-2xl bg-[#fff9e8] border border-[#f8df9c] p-3.5">
                <div className="text-xs font-extrabold text-[#9a6700]">
                  {botState.lightLevel < lightThreshold ? '🌙 Dark Room' : '☀️ Bright Room'}
                </div>
                <div className="text-2xl font-black text-[#25304a] mt-1">
                  {botState.lightLevel}
                </div>
                <div className="w-full h-2.5 bg-white rounded-full overflow-hidden mt-2 border border-[#f8df9c]">
                  <div
                    className="h-full bg-[#f59e0b] transition-all"
                    style={{
                      width: `${Math.min(100, (botState.lightLevel / 1023) * 100)}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] font-bold text-[#6d7891] mt-1">
                  Dark &lt; {lightThreshold} · Btn: {botState.buttonPressed ? '🟢 ON' : '⚪ Off'}
                </div>
              </div>

              {/* Sound Sensor */}
              <div className="rounded-2xl bg-[#f5f3ff] border border-[#ddd6fe] p-3.5">
                <div className="text-xs font-extrabold text-[#5b21b6]">
                  {botState.soundLevel >= soundThreshold ? '👏 Loud / Clap!' : '🎤 Sound Sensor'}
                </div>
                <div className="text-2xl font-black text-[#25304a] mt-1">
                  {botState.soundLevel}
                </div>
                <div className="w-full h-2.5 bg-white rounded-full overflow-hidden mt-2 border border-[#ddd6fe]">
                  <div
                    className={`h-full transition-all ${
                      botState.soundLevel >= soundThreshold ? 'bg-[#f43f5e]' : 'bg-[#8b5cf6]'
                    }`}
                    style={{
                      width: `${Math.min(100, (botState.soundLevel / 1023) * 100)}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] font-bold text-[#6d7891] mt-1">
                  {botState.soundLevel >= soundThreshold
                    ? `🔊 Triggered (≥${soundThreshold})!`
                    : `🤫 Quiet (triggers ≥${soundThreshold})`}
                </div>
              </div>
            </div>
          </div>

          {/* Living-Room Toy Obstacle Course Stopwatch */}
          <div className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#ffe9ef] text-[#d94867] flex items-center justify-center">
                <Timer className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-black text-sm text-[#25304a]">
                  🏁 Living-Room Slalom Stopwatch
                </h4>
                <p className="text-xs font-bold text-[#6d7891]">
                  Put Chicky, Enid, Octy &amp; Lamby on the floor and time your fastest lap!
                </p>
                {bestLapMs !== null && (
                  <p className="text-xs font-extrabold text-[#158062] mt-0.5">
                    🏆 Fastest Record: {formatTime(bestLapMs)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-2xl font-black text-[#25304a] bg-[#f8f5f0] px-3.5 py-1.5 rounded-2xl border border-[#e5dcd2]">
                {formatTime(stopwatchMs)}
              </span>
              {!timerRunning ? (
                <button
                  type="button"
                  onClick={() => setTimerRunning(true)}
                  className="px-3.5 py-2 rounded-2xl bg-[#158062] text-white font-extrabold text-xs flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Start
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    if (stopwatchMs > 1000 && (bestLapMs === null || stopwatchMs < bestLapMs)) {
                      setBestLapMs(stopwatchMs);
                    }
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-[#f46b87] text-white font-extrabold text-xs flex items-center gap-1"
                >
                  <Square className="w-3.5 h-3.5 fill-current" /> Finish!
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setStopwatchMs(0);
                }}
                className="p-2 rounded-xl bg-[#f8f5f0] text-[#6d7891] hover:text-[#25304a]"
                title="Reset stopwatch"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Rainbow Robot Piano & Instant LED Mixer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
            <h3 className="font-black text-base text-[#25304a]">
              🎹 Rainbow Buzzer Piano &amp; Song Recorder
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setIsRecordingSong((r) => !r)}
                className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 border transition ${
                  isRecordingSong
                    ? 'bg-[#ef4444] text-white border-[#dc2626] animate-pulse'
                    : 'bg-[#fff1f2] text-[#be123c] border-[#fda4af] hover:bg-[#ffe4e6]'
                }`}
              >
                <Circle className="w-3 h-3 fill-current" />
                {isRecordingSong ? 'Recording... (Tap to Stop)' : 'Record My Song'}
              </button>
              {recordedNotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const generated: BlockItem[] = recordedNotes.flatMap((nKey) => {
                      const info = NOTE_FREQUENCIES[nKey] || NOTE_FREQUENCIES.C4;
                      return [
                        {
                          id: makeBlockId(),
                          kind: 'led' as const,
                          ledSide: 'both' as const,
                          colorHex: info.color,
                          colorName: info.shortLabel,
                        },
                        {
                          id: makeBlockId(),
                          kind: 'note' as const,
                          noteName: nKey,
                          beats: 0.5,
                        },
                      ];
                    });
                    onSendSongToStudio(generated);
                  }}
                  className="px-3 py-1 rounded-full bg-[#7c68d8] hover:bg-[#6954c9] text-white text-xs font-extrabold flex items-center gap-1 shadow-xs"
                >
                  <Sparkles className="w-3 h-3" />
                  Turn Into Blocks ({recordedNotes.length})
                </button>
              )}
            </div>
          </div>
          <p className="text-xs font-bold text-[#6d7891] mb-3">
            Tap keys to play live music on {calibration.botName} — or hit Record to turn your tune into coding blocks!
          </p>

          {recordedNotes.length > 0 && (
            <div className="mb-3 rounded-2xl bg-[#fbf8f4] border border-[#ebe2d8] p-2.5 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[11px] font-black text-[#25304a] mr-1">🎼 Your Tune:</span>
                {recordedNotes.map((nk, idx) => {
                  const inf = NOTE_FREQUENCIES[nk];
                  return (
                    <span
                      key={`${nk}-${idx}`}
                      className="px-2 py-0.5 rounded-lg text-white text-[11px] font-black"
                      style={{ backgroundColor: inf?.color || '#f46b87' }}
                    >
                      {inf?.shortLabel || nk}
                    </span>
                  );
                })}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={replayingCustom}
                  onClick={async () => {
                    setReplayingCustom(true);
                    try {
                      for (const nk of recordedNotes) {
                        await triggerPianoNote(nk);
                        await new Promise((r) => window.setTimeout(r, 290));
                      }
                    } finally {
                      setReplayingCustom(false);
                    }
                  }}
                  className="px-2.5 py-1 rounded-xl bg-[#158062] text-white text-[11px] font-extrabold flex items-center gap-1 disabled:opacity-50"
                >
                  <Play className="w-3 h-3 fill-current" /> Play
                </button>
                <button
                  type="button"
                  onClick={() => setRecordedNotes([])}
                  className="p-1 rounded-lg text-[#9ca3af] hover:text-[#d94867]"
                  title="Clear recorded notes"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-4 sm:grid-cols-11 gap-1.5 mb-3">
            {Object.entries(NOTE_FREQUENCIES)
              .filter(([key]) => key !== 'REST')
              .map(([key, info]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => triggerPianoNote(key)}
                  className="h-20 rounded-2xl text-white font-black text-xs shadow-xs flex flex-col items-center justify-end pb-2.5 hover:scale-105 active:scale-95 transition"
                  style={{ backgroundColor: info.color }}
                >
                  <span>{info.shortLabel}</span>
                  <span className="text-[10px] opacity-85">{key}</span>
                </button>
              ))}
          </div>

          <div className="mb-2.5 flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-black text-[#5643c7] mr-1">🎶 Live Jukebox:</span>
            {(Object.keys(JUKEBOX_SONGS) as SongKind[]).map((sk) => {
              const info = JUKEBOX_SONGS[sk];
              return (
                <button
                  key={sk}
                  type="button"
                  disabled={playingSong !== null}
                  onClick={() => triggerJukeboxSong(sk)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-extrabold transition ${
                    playingSong === sk
                      ? 'bg-[#7c68d8] text-white border-[#5643c7] animate-pulse'
                      : 'bg-[#f3f0ff] border-[#c4b5fd] text-[#5643c7] hover:bg-[#e5dfff] disabled:opacity-50'
                  }`}
                >
                  {info.emoji} {info.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {(Object.keys(SFX_SEQUENCES) as SfxKind[]).map((sk) => {
              const info = SFX_SEQUENCES[sk];
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => triggerSfx(sk)}
                  className="px-3 py-1.5 rounded-full bg-[#ffe9f0] border border-[#f9a8c0] text-xs font-extrabold text-[#9d174d] hover:bg-[#ffd6e4]"
                >
                  {info.emoji} {info.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Instant Left / Right LED Colour Studio */}
        <div className="lg:col-span-5 bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-black text-base text-[#25304a] mb-1">🌈 Instant Eye Painter</h3>
            <p className="text-xs font-bold text-[#6d7891] mb-3">
              Paint Left LED and Right LED separately!
            </p>

            <div className="flex flex-col gap-2.5">
              {(['left', 'right', 'both'] as const).map((side) => (
                <div key={side} className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold capitalize w-20 text-[#25304a]">
                    {side === 'both' ? '✨ Both:' : side === 'left' ? '👈 Left:' : '👉 Right:'}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {LED_PALETTE.map((c) => (
                      <button
                        key={`${side}-${c.hex}`}
                        type="button"
                        onClick={() => triggerLed(side, c.hex)}
                        title={`${side} ${c.name}`}
                        className="w-6 h-6 rounded-full border-2 border-white shadow-xs hover:scale-125 transition"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => triggerLed('both', '#000000')}
            className="self-start px-3 py-1.5 rounded-full bg-[#f8f5f0] border border-[#dfd5c9] text-xs font-extrabold text-[#6d7891]"
          >
            🌑 Turn Both Lights Off
          </button>
        </div>
      </div>
    </div>
  );
};
