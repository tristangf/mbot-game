import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Flashlight, Play, Plug, RotateCcw, Square } from 'lucide-react';
import type { MbotHardwareDriver } from '../lib/mbotHardware';
import { playSimTone } from '../lib/soundAndSpeech';
import type { ConnectionMode, LiveBotState, MbotCalibration } from '../types';

interface TorchChaserGameProps {
  calibration: MbotCalibration;
  hardware: MbotHardwareDriver;
  connectionMode: ConnectionMode;
  botState: LiveBotState;
  onOpenWiring: () => void;
}

interface Firefly {
  id: number;
  x: number;
  y: number;
}

function makeFirefly(id: number): Firefly {
  return {
    id,
    x: 55 + Math.round(Math.random() * 290),
    y: 45 + Math.round(Math.random() * 170),
  };
}

export function computeDualLightSteer(
  leftLight: number,
  rightLight: number,
  threshold: number,
  dualMode: boolean
): { leftMotor: number; rightMotor: number; action: 'left' | 'right' | 'forward' | 'wait' } {
  if (!dualMode) {
    if (leftLight >= threshold) {
      return { leftMotor: 140, rightMotor: 140, action: 'forward' };
    }
    return { leftMotor: 0, rightMotor: 0, action: 'wait' };
  }
  const brightest = Math.max(leftLight, rightLight);
  if (brightest < threshold) {
    return { leftMotor: 0, rightMotor: 0, action: 'wait' };
  }
  const diff = leftLight - rightLight;
  if (diff > 55) {
    // Left sensor is brighter -> steer left (slow left wheel, faster right wheel)
    return { leftMotor: 65, rightMotor: 155, action: 'left' };
  }
  if (diff < -55) {
    // Right sensor is brighter -> steer right (faster left wheel, slow right wheel)
    return { leftMotor: 155, rightMotor: 65, action: 'right' };
  }
  return { leftMotor: 145, rightMotor: 145, action: 'forward' };
}

export const TorchChaserGame: React.FC<TorchChaserGameProps> = ({
  calibration,
  hardware,
  connectionMode,
  botState,
  onOpenWiring,
}) => {
  const [mode, setMode] = useState<'virtual' | 'real'>('virtual');
  const [running, setRunning] = useState(false);
  const [threshold, setThreshold] = useState(420);
  const [score, setScore] = useState(0);

  // Virtual dark-rug state
  const [botPos, setBotPos] = useState({ x: 110, y: 130, angleDeg: 0 });
  const [torchPos, setTorchPos] = useState({ x: 280, y: 120, on: true });
  const [firefly, setFirefly] = useState<Firefly>(() => ({ id: 1, x: 280, y: 120 }));
  const [simSensors, setSimSensors] = useState({ left: 620, right: 620, action: 'wait' as 'left' | 'right' | 'forward' | 'wait' });

  const torchRef = useRef(torchPos);
  torchRef.current = torchPos;
  const fireflyRef = useRef(firefly);
  fireflyRef.current = firefly;
  const botPosRef = useRef(botPos);
  botPosRef.current = botPos;
  const thresholdRef = useRef(threshold);
  thresholdRef.current = threshold;
  const botStateRef = useRef(botState);
  botStateRef.current = botState;
  const lastActionRef = useRef<string>('');

  const hasDualLight = (calibration.lightRightPort ?? 0) >= 1 && (calibration.lightRightPort ?? 0) <= 4;
  const realConnected = connectionMode !== 'disconnected';

  // Stop real motors safely on unmount or mode stop
  useEffect(() => {
    return () => {
      if (hardware.getMode() !== 'disconnected') {
        void hardware.stopAll();
      }
    };
  }, [hardware]);

  // Game loop for Virtual Dark Rug OR Real mBot Torch-Chasing
  useEffect(() => {
    if (!running) return;

    if (mode === 'virtual') {
      const id = window.setInterval(() => {
        const cur = botPosRef.current;
        const torch = torchRef.current;
        const rad = (cur.angleDeg * Math.PI) / 180;

        // Compute virtual Left & Right light sensors mounted at +32° / -32° on mBot's nose
        let leftVal = 90;
        let rightVal = 90;
        if (torch.on) {
          const leftSensorX = cur.x + Math.cos(rad - 0.55) * 20;
          const leftSensorY = cur.y + Math.sin(rad - 0.55) * 20;
          const rightSensorX = cur.x + Math.cos(rad + 0.55) * 20;
          const rightSensorY = cur.y + Math.sin(rad + 0.55) * 20;

          const dLeft = Math.hypot(torch.x - leftSensorX, torch.y - leftSensorY);
          const dRight = Math.hypot(torch.x - rightSensorX, torch.y - rightSensorY);
          leftVal = Math.max(90, Math.min(1000, Math.round(1020 - dLeft * 2.9)));
          rightVal = Math.max(90, Math.min(1000, Math.round(1020 - dRight * 2.9)));
        }

        const steer = computeDualLightSteer(leftVal, rightVal, thresholdRef.current, true);
        setSimSensors({ left: leftVal, right: rightVal, action: steer.action });

        if (steer.action !== 'wait') {
          let nextAngle = cur.angleDeg;
          if (steer.action === 'left') nextAngle -= 6.5;
          if (steer.action === 'right') nextAngle += 6.5;
          const nextRad = (nextAngle * Math.PI) / 180;
          const speed = steer.action === 'forward' ? 4.4 : 2.8;
          const nx = Math.max(26, Math.min(374, cur.x + Math.cos(nextRad) * speed));
          const ny = Math.max(26, Math.min(234, cur.y + Math.sin(nextRad) * speed));

          const nextPose = { x: nx, y: ny, angleDeg: nextAngle };
          botPosRef.current = nextPose;
          setBotPos(nextPose);

          // Did mBot catch the glowing firefly?
          const ff = fireflyRef.current;
          if (Math.hypot(nx - ff.x, ny - ff.y) < 28) {
            const nextFf = makeFirefly(ff.id + 1);
            fireflyRef.current = nextFf;
            setFirefly(nextFf);
            setScore((s) => {
              const nextScore = s + 1;
              if (nextScore % 5 === 0) {
                confetti({ particleCount: 40, spread: 55, origin: { y: 0.7 } });
              }
              return nextScore;
            });
            playSimTone(880, 120, calibration.simAudio);
          }
        }
      }, 50);
      return () => window.clearInterval(id);
    }

    // Real mBot Torch-Chaser loop
    lastActionRef.current = '';
    const id = window.setInterval(() => {
      if (hardware.getMode() === 'disconnected') return;
      const live = botStateRef.current;
      const leftVal = live.lightLevel;
      const rightVal = live.lightRightLevel ?? live.lightLevel;
      const steer = computeDualLightSteer(leftVal, rightVal, thresholdRef.current, hasDualLight);

      if (steer.action !== lastActionRef.current) {
        lastActionRef.current = steer.action;
        void hardware.setMotors(steer.leftMotor, steer.rightMotor);
        if (steer.action === 'wait') {
          void hardware.setLeds('both', { r: 56, g: 189, b: 248 });
        } else {
          void hardware.setLeds('both', { r: 250, g: 204, b: 21 });
        }
      }
    }, 280);

    return () => {
      window.clearInterval(id);
      if (hardware.getMode() !== 'disconnected') {
        void hardware.stopAll();
      }
    };
  }, [running, mode, hasDualLight, hardware, calibration.simAudio]);

  const handleStop = () => {
    setRunning(false);
    if (hardware.getMode() !== 'disconnected') {
      void hardware.stopAll();
    }
  };

  const handleSvgPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(18, Math.min(382, ((e.clientX - rect.left) / rect.width) * 400));
    const y = Math.max(18, Math.min(242, ((e.clientY - rect.top) / rect.height) * 260));
    setTorchPos({ x, y, on: true });
  };

  const liveLeft = mode === 'virtual' ? simSensors.left : botState.lightLevel;
  const liveRight =
    mode === 'virtual'
      ? simSensors.right
      : hasDualLight
        ? (botState.lightRightLevel ?? botState.lightLevel)
        : botState.lightLevel;
  const liveSteer = computeDualLightSteer(
    liveLeft,
    liveRight,
    threshold,
    mode === 'virtual' || hasDualLight
  );

  const actionLabel =
    !running
      ? '⏸️ Press Start to chase the torch!'
      : liveSteer.action === 'left'
        ? '⬅️ Brighter on LEFT — Steering Left!'
        : liveSteer.action === 'right'
          ? '➡️ Brighter on RIGHT — Steering Right!'
          : liveSteer.action === 'forward'
            ? '⬆️ Torch Straight Ahead — Zooming Forward!'
            : '🌙 Waiting for a bright torch beam...';

  return (
    <div className="bg-gradient-to-br from-[#1e1b4b] via-[#272262] to-[#312e81] text-white rounded-3xl border-2 border-[#6366f1] p-5 shadow-md flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#facc15]/20 border border-[#facc15]/50 flex items-center justify-center text-2xl">
            🔦
          </div>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#fde047]">
              Interactive Light-Chasing Game
            </span>
            <h3 className="text-lg font-black leading-tight">
              Firefly Torch-Chaser Arena!
            </h3>
            <p className="text-xs font-bold text-[#c7d2fe] mt-0.5">
              Drag the torch on the dark rug to guide mBot to fireflies — or switch to{' '}
              <strong>Real mBot</strong> and chase a real flashlight with Left &amp; Right Light Sensors!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenWiring}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-xs font-extrabold flex items-center gap-1.5"
          >
            <Plug className="w-3.5 h-3.5 text-[#fde047]" />
            Dual-Light Wiring
          </button>
          <div className="px-3 py-1.5 rounded-xl bg-[#facc15]/20 border border-[#facc15]/50 text-xs font-black text-[#fef08a]">
            ✨ Fireflies Caught: {score}
          </div>
        </div>
      </div>

      {/* Mode Switcher + Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-2xl border border-white/15">
          <button
            type="button"
            onClick={() => {
              handleStop();
              setMode('virtual');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition ${
              mode === 'virtual' ? 'bg-[#facc15] text-[#1e1b4b]' : 'text-[#e0e7ff] hover:bg-white/10'
            }`}
          >
            🎮 Virtual Dark Rug
          </button>
          <button
            type="button"
            onClick={() => {
              handleStop();
              setMode('real');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition ${
              mode === 'real' ? 'bg-[#34d399] text-[#064e3b]' : 'text-[#e0e7ff] hover:bg-white/10'
            }`}
          >
            🤖 Real mBot {hasDualLight ? '(Dual Light!)' : '(Single Light)'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {!running ? (
            <button
              type="button"
              disabled={mode === 'real' && !realConnected}
              onClick={() => setRunning(true)}
              className="px-4 py-2 rounded-2xl bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-45 text-white text-xs font-black flex items-center gap-1.5 shadow-sm"
            >
              <Play className="w-4 h-4 fill-current" />
              {mode === 'real' ? 'Start Real Torch-Chaser!' : 'Start Firefly Chase!'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStop}
              className="px-4 py-2 rounded-2xl bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-black flex items-center gap-1.5 shadow-sm"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop mBot
            </button>
          )}
          {mode === 'virtual' && (
            <button
              type="button"
              onClick={() => {
                setScore(0);
                setBotPos({ x: 110, y: 130, angleDeg: 0 });
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              title="Reset Firefly Score"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content: Virtual Arena OR Real mBot Live Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-center">
        {mode === 'virtual' ? (
          <div className="lg:col-span-8 rounded-2xl overflow-hidden border-2 border-[#818cf8]/50 bg-[#0f172a] relative">
            <svg
              viewBox="0 0 400 260"
              onPointerMove={handleSvgPointer}
              onPointerDown={handleSvgPointer}
              className="w-full h-auto touch-none cursor-crosshair select-none block"
            >
              <defs>
                <radialGradient id="torchGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="#facc15" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Subtle starfield dots */}
              {[35, 95, 165, 245, 325, 370].map((sx, i) => (
                <circle
                  key={sx}
                  cx={sx}
                  cy={28 + ((i * 53) % 210)}
                  r="1.5"
                  fill="#94a3b8"
                  opacity="0.5"
                />
              ))}

              {/* Torch light pool */}
              {torchPos.on && (
                <g>
                  <circle cx={torchPos.x} cy={torchPos.y} r="68" fill="url(#torchGlow)" />
                  <text x={torchPos.x} y={torchPos.y + 7} textAnchor="middle" fontSize="20">
                    🔦
                  </text>
                </g>
              )}

              {/* Glowing Firefly target */}
              <g>
                <circle cx={firefly.x} cy={firefly.y} r="16" fill="#fde047" opacity="0.28" />
                <text x={firefly.x} y={firefly.y + 6} textAnchor="middle" fontSize="18">
                  ✨
                </text>
              </g>

              {/* Mini mBot with Left & Right Light Sensor whiskers */}
              <g transform={`translate(${botPos.x}, ${botPos.y}) rotate(${botPos.angleDeg})`}>
                <rect x="-18" y="-15" width="36" height="30" rx="8" fill="#3898ec" stroke="#bae6fd" strokeWidth="2" />
                {/* Left & Right Light Sensors on nose */}
                <circle cx="17" cy="-10" r="4.5" fill={liveSteer.action === 'left' || liveSteer.action === 'forward' ? '#fde047' : '#94a3b8'} stroke="#1e293b" strokeWidth="1.2" />
                <circle cx="17" cy="10" r="4.5" fill={liveSteer.action === 'right' || liveSteer.action === 'forward' ? '#fde047' : '#94a3b8'} stroke="#1e293b" strokeWidth="1.2" />
                <text x="-2" y="5" textAnchor="middle" fontSize="13">
                  🤖
                </text>
              </g>
            </svg>
            <div className="px-3 py-1.5 bg-black/40 text-[11px] font-bold text-[#e0e7ff] flex items-center justify-between">
              <span>👆 Move your mouse or finger on the dark rug to shine the torch!</span>
              <span className="text-[#fde047] font-black">{actionLabel}</span>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-8 rounded-2xl border-2 border-[#34d399]/50 bg-black/25 p-4 flex flex-col gap-3">
            {!realConnected ? (
              <div className="text-xs font-bold text-[#fde68a]">
                🔌 Connect your real mBot via Bluetooth or USB first, then press{' '}
                <strong>Start Real Torch-Chaser!</strong>
              </div>
            ) : (
              <div className="text-xs font-bold text-[#a7f3d0]">
                ✅ Connected to <strong>{calibration.botName}</strong>!{' '}
                {hasDualLight
                  ? `Dual-Light Steering Active (Left: Port ${calibration.lightPort}, Right: Port ${calibration.lightRightPort}). Shine a torch left, right, or straight ahead!`
                  : `Single-Light Mode (Port ${calibration.lightPort}). Plug a 2nd Light Sensor into Port 4 and pick "Dual-Light Torch Chaser!" in Wiring for Left/Right steering!`}
              </div>
            )}
            <div className="rounded-xl bg-white/10 p-3 text-center text-sm font-black text-[#fef08a]">
              {actionLabel}
            </div>
          </div>
        )}

        {/* Live Left & Right Light Sensor Meters + Sensitivity Slider */}
        <div className="lg:col-span-4 rounded-2xl bg-black/25 border border-white/15 p-3.5 flex flex-col gap-3 text-xs">
          <div className="font-black text-[#fef08a] flex items-center gap-1.5">
            <Flashlight className="w-4 h-4" />
            Live Light Sensor Meters
          </div>

          <div>
            <div className="flex justify-between font-bold mb-1">
              <span>☀️ Left Light {mode === 'real' ? `(P${calibration.lightPort})` : ''}</span>
              <span className="font-black text-[#fde047]">{liveLeft}</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f472b6] to-[#facc15] transition-all duration-100"
                style={{ width: `${Math.min(100, Math.round((liveLeft / 1023) * 100))}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between font-bold mb-1">
              <span>
                🔦 Right Light{' '}
                {mode === 'real'
                  ? hasDualLight
                    ? `(P${calibration.lightRightPort})`
                    : '(Single)'
                  : ''}
              </span>
              <span className="font-black text-[#fb923c]">{liveRight}</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#fb923c] to-[#fde047] transition-all duration-100"
                style={{ width: `${Math.min(100, Math.round((liveRight / 1023) * 100))}%` }}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-white/15">
            <div className="flex justify-between font-bold text-[11px] mb-1">
              <span>Torch Brightness Threshold</span>
              <span className="text-[#fde047] font-black">{threshold}</span>
            </div>
            <input
              type="range"
              aria-label="Torch brightness threshold"
              min={150}
              max={850}
              step={20}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full accent-[#facc15]"
            />
            <p className="text-[10.5px] text-[#c7d2fe] mt-0.5">
              Raise this in a bright room so mBot only chases your torch beam!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
