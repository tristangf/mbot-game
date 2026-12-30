import React, { useRef, useState } from 'react';
import { RotateCcw, SlidersHorizontal, Sun, Moon } from 'lucide-react';
import { TOY_FRIENDS } from '../data/curriculum';
import { DEFAULT_SENSOR_THRESHOLDS } from '../lib/programRunner';
import type { ArenaCollectible, ArenaToyProp, LiveBotState, MbotCalibration, ToyFriendId } from '../types';

interface VirtualArenaProps {
  botState: LiveBotState;
  calibration: MbotCalibration;
  toyProps: ArenaToyProp[];
  onChangeToyProps: (next: ArenaToyProp[]) => void;
  trackMode: 'none' | 'lineEdge' | 'ovalTrack';
  onChangeTrackMode: (next: 'none' | 'lineEdge' | 'ovalTrack') => void;
  roomDark: boolean;
  onToggleRoomDark: () => void;
  roomLoud?: boolean;
  onToggleRoomLoud?: () => void;
  onResetArena: () => void;
  onToggleSensorTuner?: () => void;
  isConnectedHardware: boolean;
  collectibles?: ArenaCollectible[];
  collectedIds?: string[];
  ghostPath?: Array<{ x: number; y: number }>;
}

export const VirtualArena: React.FC<VirtualArenaProps> = ({
  botState,
  calibration,
  toyProps,
  onChangeToyProps,
  trackMode,
  onChangeTrackMode,
  roomDark,
  onToggleRoomDark,
  roomLoud = false,
  onToggleRoomLoud,
  onResetArena,
  onToggleSensorTuner,
  isConnectedHardware,
  collectibles = [],
  collectedIds = [],
  ghostPath = [],
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const soundThreshold = calibration.soundThreshold ?? DEFAULT_SENSOR_THRESHOLDS.soundThreshold;
  const lightThreshold = calibration.lightThreshold ?? DEFAULT_SENSOR_THRESHOLDS.lightThreshold;
  const ultrasonicThresholdCm =
    calibration.ultrasonicThresholdCm ?? DEFAULT_SENSOR_THRESHOLDS.ultrasonicThresholdCm;

  const clientToSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 200, y: 160 };
    const rect = svg.getBoundingClientRect();
    const x = Math.max(24, Math.min(376, ((clientX - rect.left) / rect.width) * 400));
    const y = Math.max(24, Math.min(296, ((clientY - rect.top) / rect.height) * 320));
    return { x, y };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx === null) return;
    const pt = clientToSvgCoords(e.clientX, e.clientY);
    const next = toyProps.map((p, idx) => (idx === draggingIdx ? { ...p, x: pt.x, y: pt.y } : p));
    onChangeToyProps(next);
  };

  const toggleBuddyInArena = (id: ToyFriendId) => {
    const exists = toyProps.some((p) => p.id === id);
    if (exists) {
      onChangeToyProps(toyProps.filter((p) => p.id !== id));
    } else {
      onChangeToyProps([
        ...toyProps,
        { id, x: 280, y: 90 + ((toyProps.length * 55) % 180) },
      ]);
    }
  };

  const skin = calibration.chassisSkin || 'classic';
  const chassisFill =
    skin === 'rainbow'
      ? 'url(#skinRainbow)'
      : skin === 'galaxy'
        ? '#312e81'
        : skin === 'dino'
          ? '#16a34a'
          : skin === 'mermaid'
            ? '#06b6d4'
            : calibration.chassisColor === 'pink'
              ? '#f46b87'
              : '#3898ec';
  const chassisStroke =
    skin === 'rainbow'
      ? '#7c3aed'
      : skin === 'galaxy'
        ? '#818cf8'
        : skin === 'dino'
          ? '#15803d'
          : skin === 'mermaid'
            ? '#0e7490'
            : calibration.chassisColor === 'pink'
              ? '#be2e50'
              : '#1d68b8';

  const leftLedCss = `rgb(${botState.leftLed.r}, ${botState.leftLed.g}, ${botState.leftLed.b})`;
  const rightLedCss = `rgb(${botState.rightLed.r}, ${botState.rightLed.g}, ${botState.rightLed.b})`;
  const leftLit = botState.leftLed.r + botState.leftLed.g + botState.leftLed.b > 25;
  const rightLit = botState.rightLed.r + botState.rightLed.g + botState.rightLed.b > 25;

  const sonarLengthPx = Math.min(220, Math.max(14, botState.ultrasonicCm * 2.2));

  return (
    <div className="bg-white rounded-3xl border-2 border-[#eee6dc] shadow-sm p-3.5 flex flex-col gap-2.5">
      {/* Arena Header & Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-lg">🗺️</span>
          <div>
            <h3 className="font-extrabold text-sm text-[#25304a] leading-tight">
              {calibration.botName}&apos;s Test Rug
            </h3>
            <p className="text-[11px] text-[#6d7891]">
              Drag toy buddies to test ultrasonic eyes!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {collectibles.length > 0 && (
            <span className="px-2.5 py-1 rounded-full text-xs font-black bg-[#fff4db] text-[#92400e] border border-[#f8cc71]">
              ⭐ {collectedIds.length}/{collectibles.length} Rug Stars
            </span>
          )}
          <button
            type="button"
            onClick={onToggleRoomDark}
            className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 border transition ${
              roomDark
                ? 'bg-[#25304a] text-[#ffd36e] border-[#25304a]'
                : 'bg-[#fff9e6] text-[#8a6100] border-[#f4dc9c]'
            }`}
            title="Switch between Bright Day Room and Dark Night Room"
          >
            {roomDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {roomDark ? 'Night' : 'Day'}
          </button>

          {onToggleRoomLoud && (
            <button
              type="button"
              onClick={onToggleRoomLoud}
              className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 border transition ${
                roomLoud
                  ? 'bg-[#ffe4ea] text-[#be123c] border-[#f46b87]'
                  : 'bg-[#f8f5f0] text-[#6d7891] border-[#e5dcd2]'
              }`}
              title="Toggle Loud Clap / Quiet Room to test the Light & Sound Add-On Sound Sensor"
            >
              <span>{roomLoud ? '👏 Clap!' : '🤫 Quiet'}</span>
            </button>
          )}

          <select
            aria-label="Black tape floor track"
            value={trackMode}
            onChange={(e) =>
              onChangeTrackMode(e.target.value as 'none' | 'lineEdge' | 'ovalTrack')
            }
            className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#f3f0ff] text-[#5643c7] border border-[#d6cdfa]"
          >
            <option value="none">No Floor Tape</option>
            <option value="lineEdge">⬛ Tape Cliff Line</option>
            <option value="ovalTrack">⭕ Oval Tape Track</option>
          </select>

          <button
            type="button"
            onClick={onResetArena}
            className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#fff1f4] text-[#d94867] border border-[#fbcdd7] flex items-center gap-1 hover:bg-[#ffe2e8]"
            title="Reset mBot position and clear trail"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* SVG 2D Arena */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-[#e8dfd5]">
        <svg
          ref={svgRef}
          viewBox="0 0 400 320"
          className="w-full h-auto block touch-none select-none"
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingIdx(null)}
          onPointerLeave={() => setDraggingIdx(null)}
        >
          <defs>
            <linearGradient id="skinRainbow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f46b87" />
              <stop offset="35%" stopColor="#facc15" />
              <stop offset="70%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#7c68d8" />
            </linearGradient>
          </defs>
          {/* Background Carpet */}
          <rect
            x="0"
            y="0"
            width="400"
            height="320"
            fill={roomDark ? '#1e243b' : '#fdf7ef'}
          />
          {/* Cosy Rug Inner Border */}
          <rect
            x="12"
            y="12"
            width="376"
            height="296"
            rx="18"
            fill={roomDark ? '#262f4d' : '#fffcf8'}
            stroke={roomDark ? '#3d4a75' : '#efe4d6'}
            strokeWidth="3"
          />

          {/* Subtle Measurement Grid (every 44px = 20cm) */}
          {[56, 100, 144, 188, 232, 276, 320, 364].map((gx) => (
            <line
              key={`gx-${gx}`}
              x1={gx}
              y1="14"
              x2={gx}
              y2="306"
              stroke={roomDark ? '#323d63' : '#f4ece1'}
              strokeWidth="1"
            />
          ))}
          {[56, 100, 144, 188, 232, 276].map((gy) => (
            <line
              key={`gy-${gy}`}
              x1="14"
              y1={gy}
              x2="386"
              y2={gy}
              stroke={roomDark ? '#323d63' : '#f4ece1'}
              strokeWidth="1"
            />
          ))}

          {/* Virtual Black Electrical Tape Tracks */}
          {trackMode === 'lineEdge' && (
            <g>
              <rect
                x="290"
                y="16"
                width="18"
                height="288"
                rx="4"
                fill="#18181b"
              />
              <text
                x="299"
                y="32"
                textAnchor="middle"
                fill="#fbbf24"
                fontSize="8"
                fontWeight="bold"
              >
                TAPE
              </text>
            </g>
          )}

          {trackMode === 'ovalTrack' && (
            <ellipse
              cx="200"
              cy="160"
              rx="125"
              ry="92"
              fill="none"
              stroke="#18181b"
              strokeWidth="18"
            />
          )}

          {/* Faint Ghost Path Preview from current blocks */}
          {ghostPath.length > 1 && (
            <g opacity="0.65">
              <polyline
                points={ghostPath.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                fill="none"
                stroke={roomDark ? '#93c5fd' : '#7c68d8'}
                strokeWidth="2.5"
                strokeDasharray="6 5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={ghostPath[ghostPath.length - 1].x}
                cy={ghostPath[ghostPath.length - 1].y}
                r="5.5"
                fill="none"
                stroke={roomDark ? '#ffd36e' : '#f46b87'}
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* Collectible Rug Stars / Cupcakes / Delivery Targets */}
          {collectibles.map((item) => {
            const picked = collectedIds.includes(item.id);
            return (
              <g
                key={item.id}
                transform={`translate(${item.x}, ${item.y})`}
                opacity={picked ? 0.35 : 1}
              >
                <circle
                  r={picked ? 12 : 16}
                  fill={picked ? '#d1fae5' : '#fff7d6'}
                  stroke={picked ? '#10b981' : '#f59e0b'}
                  strokeWidth="2"
                  strokeDasharray={picked ? 'none' : '3 2'}
                />
                <text x="0" y="5" textAnchor="middle" fontSize={picked ? '12' : '16'}>
                  {picked ? '✓' : item.icon}
                </text>
              </g>
            );
          })}

          {/* Glowing Driving Trail */}
          {botState.trail.map((pt, idx) => {
            if (idx === 0) return null;
            const prev = botState.trail[idx - 1];
            return (
              <line
                key={`tr-${idx}`}
                x1={prev.x}
                y1={prev.y}
                x2={pt.x}
                y2={pt.y}
                stroke={pt.color}
                strokeWidth="4"
                strokeLinecap="round"
                opacity={0.45 + (idx / botState.trail.length) * 0.45}
              />
            );
          })}

          {/* Draggable Clubhouse Toy Friends */}
          {toyProps.map((prop, idx) => {
            const friend = TOY_FRIENDS[prop.id];
            return (
              <g
                key={`${prop.id}-${idx}`}
                transform={`translate(${prop.x}, ${prop.y})`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDraggingIdx(idx);
                }}
                style={{ cursor: 'grab' }}
              >
                <circle
                  r="24"
                  fill={friend.softBg}
                  stroke={friend.color}
                  strokeWidth="2.5"
                  opacity="0.95"
                />
                <image
                  href={friend.pose}
                  x="-20"
                  y="-22"
                  width="40"
                  height="40"
                />
                <rect
                  x="-22"
                  y="16"
                  width="44"
                  height="13"
                  rx="6"
                  fill={friend.color}
                />
                <text
                  x="0"
                  y="25.5"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="8.5"
                  fontWeight="800"
                >
                  {friend.name}
                </text>
              </g>
            );
          })}

          {/* Virtual mBot v1 */}
          <g transform={`translate(${botState.x}, ${botState.y}) rotate(${botState.angleDeg})`}>
            {/* Ultrasonic Sonar Cone */}
            <polygon
              points={`16,0 ${16 + sonarLengthPx},${-sonarLengthPx * 0.24} ${16 + sonarLengthPx},${sonarLengthPx * 0.24}`}
              fill={botState.ultrasonicCm <= ultrasonicThresholdCm ? 'rgba(244, 107, 135, 0.24)' : 'rgba(45, 212, 191, 0.20)'}
              stroke={botState.ultrasonicCm <= ultrasonicThresholdCm ? '#f46b87' : '#2dd4bf'}
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Left & Right Rubber Wheels */}
            <rect x="-13" y="-20" width="22" height="6" rx="3" fill="#1f2937" />
            <rect x="-13" y="14" width="22" height="6" rx="3" fill="#1f2937" />

            {/* mBot Aluminium Chassis */}
            <rect
              x="-16"
              y="-15"
              width="32"
              height="30"
              rx="7"
              fill={chassisFill}
              stroke={chassisStroke}
              strokeWidth="2"
            />

            {/* White mCore Top Shell */}
            <rect
              x="-11"
              y="-11"
              width="20"
              height="22"
              rx="4"
              fill="#ffffff"
              stroke="#dbe3ef"
              strokeWidth="1"
            />

            {/* Left RGB LED (top-left of mCore facing forward: y = -6) */}
            {leftLit && (
              <circle cx="2" cy="-6" r="8" fill={leftLedCss} opacity="0.4" />
            )}
            <circle
              cx="2"
              cy="-6"
              r="3.8"
              fill={leftLit ? leftLedCss : '#e2e8f0'}
              stroke="#94a3b8"
              strokeWidth="0.8"
            />

            {/* Right RGB LED (y = +6) */}
            {rightLit && (
              <circle cx="2" cy="6" r="8" fill={rightLedCss} opacity="0.4" />
            )}
            <circle
              cx="2"
              cy="6"
              r="3.8"
              fill={rightLit ? rightLedCss : '#e2e8f0'}
              stroke="#94a3b8"
              strokeWidth="0.8"
            />

            {/* Front Ultrasonic Eyes (Port 3) */}
            <circle cx="16" cy="-6" r="4" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
            <circle cx="16" cy="6" r="4" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
            <circle cx="17" cy="-6" r="1.6" fill="#1e293b" />
            <circle cx="17" cy="6" r="1.6" fill="#1e293b" />
          </g>

          {/* Hat & Musical Note Overlay (unrotated above mBot) */}
          {calibration.botHat && (
            <text
              x={botState.x - 4}
              y={botState.y - 18}
              textAnchor="middle"
              fontSize="16"
            >
              {calibration.botHat}
            </text>
          )}
          {botState.buzzerHz > 0 && (
            <text
              x={botState.x + 14}
              y={botState.y - 20}
              textAnchor="middle"
              fontSize="16"
            >
              🎵
            </text>
          )}
        </svg>

        {/* Live Sensor Pill Strip at bottom of arena */}
        <div className="bg-[#f8f5f0] border-t border-[#eee6dc] px-3 py-1.5 flex items-center justify-between gap-2 flex-wrap text-xs font-bold">
          <div className="flex items-center gap-3 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded-full ${
                botState.ultrasonicCm <= ultrasonicThresholdCm
                  ? 'bg-[#ffe4ea] text-[#d94867]'
                  : 'bg-[#e6faf3] text-[#158062]'
              }`}
            >
              👀 Eyes: {botState.ultrasonicCm.toFixed(0)} cm
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#f3f0ff] text-[#5643c7]">
              ⬛ Line:{' '}
              {botState.lineValue === 3
                ? 'White Floor'
                : botState.lineValue === 0
                  ? 'Both on Black!'
                  : botState.lineValue === 1
                    ? 'Left Black'
                    : 'Right Black'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#fff6db] text-[#9c6500]">
              💡 Light: {botState.lightLevel < lightThreshold ? 'Dark' : 'Bright'} ({botState.lightLevel})
            </span>
            <span
              className={`px-2 py-0.5 rounded-full ${
                botState.soundLevel >= soundThreshold
                  ? 'bg-[#ffe4ea] text-[#be123c]'
                  : 'bg-[#ede9fe] text-[#5b21b6]'
              }`}
            >
              🎤 Sound: {botState.soundLevel >= soundThreshold ? 'Loud!' : 'Quiet'} ({botState.soundLevel})
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onToggleSensorTuner && (
              <button
                type="button"
                onClick={onToggleSensorTuner}
                className="px-2 py-0.5 rounded-full bg-white border border-[#c4b5fd] text-[#5643c7] hover:bg-[#f3f0ff] text-[11px] font-black flex items-center gap-1"
                title="Adjust Sound, Light, and Ultrasonic sensor sensitivity"
              >
                <SlidersHorizontal className="w-3 h-3" />
                Tune Sensors
              </button>
            )}
            <span className="text-[11px] text-[#6d7891]">
              {isConnectedHardware ? '🟢 Live mBot Sensors' : '🟣 Virtual Sensors'}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Toy Friend Prop Toggles */}
      <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
        <span className="text-xs font-bold text-[#6d7891]">Arena Buddies:</span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {(['chicky', 'enid', 'octy', 'lamby'] as ToyFriendId[]).map((fid) => {
            const f = TOY_FRIENDS[fid];
            const active = toyProps.some((p) => p.id === fid);
            return (
              <button
                key={fid}
                type="button"
                onClick={() => toggleBuddyInArena(fid)}
                className={`px-2.5 py-1 rounded-full text-xs font-extrabold border transition flex items-center gap-1 ${
                  active
                    ? 'bg-[#f3f0ff] border-[#7c68d8] text-[#5643c7]'
                    : 'bg-white border-[#e5dcd2] text-[#6d7891] opacity-70 hover:opacity-100'
                }`}
              >
                <span>{f.emoji}</span>
                <span>{f.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
