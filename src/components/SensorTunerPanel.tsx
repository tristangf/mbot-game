import React, { useState } from 'react';
import { RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { DEFAULT_SENSOR_THRESHOLDS } from '../lib/programRunner';
import type { LiveBotState, MbotCalibration } from '../types';

interface SensorTunerPanelProps {
  calibration: MbotCalibration;
  botState: LiveBotState;
  isConnectedHardware: boolean;
  onUpdateCalibration: (patch: Partial<MbotCalibration>) => void;
  compact?: boolean;
}

export const SensorTunerPanel: React.FC<SensorTunerPanelProps> = ({
  calibration,
  botState,
  isConnectedHardware,
  onUpdateCalibration,
  compact = false,
}) => {
  const [calibratedNote, setCalibratedNote] = useState<string | null>(null);

  const soundThreshold = calibration.soundThreshold ?? DEFAULT_SENSOR_THRESHOLDS.soundThreshold;
  const lightThreshold = calibration.lightThreshold ?? DEFAULT_SENSOR_THRESHOLDS.lightThreshold;
  const ultrasonicThresholdCm =
    calibration.ultrasonicThresholdCm ?? DEFAULT_SENSOR_THRESHOLDS.ultrasonicThresholdCm;

  const isLoud = botState.soundLevel >= soundThreshold;
  const isDark = botState.lightLevel < lightThreshold;
  const isNear = botState.ultrasonicCm <= ultrasonicThresholdCm;

  const handleAutoCalibrate = () => {
    // Place Sound trigger ~85 units above ambient room noise so a normal kid clap crosses it easily!
    const nextSound = Math.max(90, Math.min(720, Math.round((botState.soundLevel + 85) / 10) * 10));
    // Place Dark/Bright cutoff at ~65% of current room light so covering the sensor marks Dark reliably
    const nextLight = Math.max(
      120,
      Math.min(780, Math.round((botState.lightLevel * 0.65) / 10) * 10)
    );
    onUpdateCalibration({
      soundThreshold: nextSound,
      lightThreshold: nextLight,
    });
    setCalibratedNote(
      `Auto-tuned to this room! Clap triggers at ${nextSound} (room is ${botState.soundLevel}) & Dark below ${nextLight} (room is ${botState.lightLevel}).`
    );
    window.setTimeout(() => setCalibratedNote(null), 5000);
  };

  const handleReset = () => {
    onUpdateCalibration({
      soundThreshold: DEFAULT_SENSOR_THRESHOLDS.soundThreshold,
      lightThreshold: DEFAULT_SENSOR_THRESHOLDS.lightThreshold,
      ultrasonicThresholdCm: DEFAULT_SENSOR_THRESHOLDS.ultrasonicThresholdCm,
    });
    setCalibratedNote('Reset sensor triggers to Clubhouse defaults (Sound 220, Light 380, Eyes 20 cm).');
    window.setTimeout(() => setCalibratedNote(null), 4000);
  };

  return (
    <div
      className={`rounded-2xl border-2 border-[#ddd6fe] bg-[#faf8ff] ${
        compact ? 'p-3' : 'p-4'
      } flex flex-col gap-3 text-xs`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-[#7c68d8]" />
          <span className="font-black text-[#25304a]">
            Sensor Sensitivity Tuner
          </span>
          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white border border-[#ddd6fe] text-[#5b21b6]">
            {isConnectedHardware ? '🟢 Live Real mBot' : '🟣 Virtual Rug'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleAutoCalibrate}
            className="px-2.5 py-1 rounded-xl bg-[#7c68d8] hover:bg-[#6450c4] text-white font-black text-[11px] flex items-center gap-1 shadow-xs transition"
            title="Set Sound just above current room noise and Light below current room brightness"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Auto-Tune to Room
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-2 py-1 rounded-xl bg-white border border-[#dfd5c9] text-[#6d7891] hover:text-[#25304a] font-extrabold text-[11px] flex items-center gap-1"
            title="Reset sensor thresholds to default"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      {calibratedNote && (
        <div className="rounded-xl bg-[#e6faf3] border border-[#34d399] px-3 py-1.5 text-[11px] font-extrabold text-[#065f46]">
          ✅ {calibratedNote}
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-3' : 'sm:grid-cols-3'} gap-3`}>
        {/* 1. Sound Sensitivity */}
        <div className="rounded-2xl bg-white border border-[#e9e3f9] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-black text-[#5b21b6]">🎤 Sound Clap</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                isLoud ? 'bg-[#ffe4ea] text-[#be123c]' : 'bg-[#f3f0ff] text-[#5b21b6]'
              }`}
            >
              {isLoud ? `👏 TRIGGERED (${botState.soundLevel})` : `Quiet (${botState.soundLevel})`}
            </span>
          </div>

          {/* Bar meter with threshold line */}
          <div className="relative h-3 rounded-full bg-[#f1eef9] overflow-hidden border border-[#ddd6fe]">
            <div
              className={`h-full transition-all duration-100 ${
                isLoud ? 'bg-[#f43f5e]' : 'bg-[#8b5cf6]'
              }`}
              style={{ width: `${Math.min(100, (botState.soundLevel / 1023) * 100)}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-1 bg-[#25304a]"
              style={{ left: `${Math.min(99, (soundThreshold / 1023) * 100)}%` }}
              title={`Trigger threshold: ${soundThreshold}`}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold text-[#6d7891]">
            <span>Trigger at:</span>
            <strong className="text-[#25304a]">{soundThreshold}</strong>
          </div>
          <input
            type="range"
            aria-label="Sound sensor clap trigger threshold"
            min={50}
            max={800}
            step={10}
            value={soundThreshold}
            onChange={(e) => onUpdateCalibration({ soundThreshold: Number(e.target.value) })}
            className="w-full accent-[#8b5cf6]"
          />
          <div className="flex items-center gap-1 flex-wrap">
            {[
              { label: '🪶 Gentle', val: 140 },
              { label: '👏 Normal', val: 220 },
              { label: '🔊 Loud', val: 380 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onUpdateCalibration({ soundThreshold: p.val })}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ${
                  soundThreshold === p.val
                    ? 'bg-[#7c68d8] text-white border-[#7c68d8]'
                    : 'bg-[#fbf8f4] text-[#475569] border-[#e5dcd2] hover:border-[#7c68d8]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Light Dark/Bright Cutoff */}
        <div className="rounded-2xl bg-white border border-[#f8df9c] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-black text-[#9a6700]">☀️ Light Cutoff</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                isDark ? 'bg-[#312e81] text-[#fde047]' : 'bg-[#fff6db] text-[#9a6700]'
              }`}
            >
              {isDark ? `🌙 Dark (${botState.lightLevel})` : `☀️ Bright (${botState.lightLevel})`}
            </span>
          </div>

          <div className="relative h-3 rounded-full bg-[#fff9e8] overflow-hidden border border-[#f8df9c]">
            <div
              className="h-full bg-[#f59e0b] transition-all duration-100"
              style={{ width: `${Math.min(100, (botState.lightLevel / 1023) * 100)}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-1 bg-[#25304a]"
              style={{ left: `${Math.min(99, (lightThreshold / 1023) * 100)}%` }}
              title={`Dark/Bright cutoff: ${lightThreshold}`}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold text-[#6d7891]">
            <span>Dark below:</span>
            <strong className="text-[#25304a]">{lightThreshold}</strong>
          </div>
          <input
            type="range"
            aria-label="Light sensor dark vs bright cutoff"
            min={80}
            max={900}
            step={10}
            value={lightThreshold}
            onChange={(e) => onUpdateCalibration({ lightThreshold: Number(e.target.value) })}
            className="w-full accent-[#f59e0b]"
          />
          <p className="text-[10px] font-bold text-[#6d7891] leading-snug">
            External Light must be in <strong>Port 3 or 4 (ANA⚫)</strong>; for Onboard <strong>Port 6</strong>, cup a finger over the dome beside the top LEDs!
          </p>
        </div>

        {/* 3. Ultrasonic Near Distance */}
        <div className="rounded-2xl bg-white border border-[#b9ebe0] p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-black text-[#158062]">👀 Eyes Near</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                isNear ? 'bg-[#ffe4ea] text-[#be123c]' : 'bg-[#e6faf3] text-[#158062]'
              }`}
            >
              {isNear
                ? `🧸 Near (${botState.ultrasonicCm.toFixed(0)}cm)`
                : `Clear (${botState.ultrasonicCm.toFixed(0)}cm)`}
            </span>
          </div>

          <div className="relative h-3 rounded-full bg-[#e6faf3] overflow-hidden border border-[#b9ebe0]">
            <div
              className={`h-full transition-all duration-100 ${
                isNear ? 'bg-[#f43f5e]' : 'bg-[#14b8a6]'
              }`}
              style={{ width: `${Math.min(100, (botState.ultrasonicCm / 100) * 100)}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-1 bg-[#25304a]"
              style={{ left: `${Math.min(99, (ultrasonicThresholdCm / 100) * 100)}%` }}
              title={`Near trigger distance: ${ultrasonicThresholdCm} cm`}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold text-[#6d7891]">
            <span>Near under:</span>
            <strong className="text-[#25304a]">{ultrasonicThresholdCm} cm</strong>
          </div>
          <input
            type="range"
            aria-label="Ultrasonic near trigger distance in centimetres"
            min={8}
            max={60}
            step={2}
            value={ultrasonicThresholdCm}
            onChange={(e) =>
              onUpdateCalibration({ ultrasonicThresholdCm: Number(e.target.value) })
            }
            className="w-full accent-[#14b8a6]"
          />
          <p className="text-[10px] font-bold text-[#6d7891] leading-snug">
            Default stop/trigger distance for Start-on-Sensor &amp; Wait-Until!
          </p>
        </div>
      </div>
    </div>
  );
};
