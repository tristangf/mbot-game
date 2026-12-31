import React, { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Plug } from 'lucide-react';
import {
  findAnalogPortWarnings,
  findPortConflicts,
  matchSensorPresetId,
  SENSOR_CONFIG_PRESETS,
  type SensorConfigPreset,
} from '../data/sensorPresets';
import type { MbotCalibration } from '../types';

interface SensorWiringGuideProps {
  calibration: MbotCalibration;
  onUpdateCalibration: (patch: Partial<MbotCalibration>) => void;
}

interface PortOccupant {
  icon: string;
  label: string;
  shortLabel: string;
  wireColor: string;
  bgColor: string;
}

function getPortOccupants(ports: SensorConfigPreset['ports']): Record<1 | 2 | 3 | 4, PortOccupant[]> {
  const map: Record<1 | 2 | 3 | 4, PortOccupant[]> = { 1: [], 2: [], 3: [], 4: [] };
  const put = (p: number, occ: PortOccupant) => {
    if (p === 1 || p === 2 || p === 3 || p === 4) {
      map[p].push(occ);
    }
  };
  put(ports.extLedPort, {
    icon: '💡',
    label: 'Me RGB LED (4-LED)',
    shortLabel: '4-LED RGB',
    wireColor: '#f59e0b',
    bgColor: '#fef3c7',
  });
  put(ports.linePort, {
    icon: '〰️',
    label: 'Me Line Follower',
    shortLabel: 'Line Sensor',
    wireColor: '#10b981',
    bgColor: '#d1fae5',
  });
  put(ports.ultrasonicPort, {
    icon: '👀',
    label: 'Me Ultrasonic Eyes',
    shortLabel: 'Ultrasonic',
    wireColor: '#3b82f6',
    bgColor: '#dbeafe',
  });
  put(ports.soundPort, {
    icon: '🎤',
    label: 'Me Sound Sensor',
    shortLabel: 'Sound Mic',
    wireColor: '#8b5cf6',
    bgColor: '#ede9fe',
  });
  const hasDualLight = ports.lightRightPort >= 1 && ports.lightRightPort <= 4;
  if (ports.lightPort >= 1 && ports.lightPort <= 4) {
    put(ports.lightPort, {
      icon: '☀️',
      label: hasDualLight ? 'Left Me Light Sensor' : 'External Me Light',
      shortLabel: hasDualLight ? 'Left Light' : 'Light Sensor',
      wireColor: '#ec4899',
      bgColor: '#fce7f3',
    });
  }
  if (hasDualLight) {
    put(ports.lightRightPort, {
      icon: '🔦',
      label: 'Right Me Light Sensor',
      shortLabel: 'Right Light',
      wireColor: '#f97316',
      bgColor: '#ffedd5',
    });
  }
  return map;
}

export const SensorWiringGuide: React.FC<SensorWiringGuideProps> = ({
  calibration,
  onUpdateCalibration,
}) => {
  const activePresetId = matchSensorPresetId(calibration);
  const [selectedId, setSelectedId] = useState<string>(activePresetId || 'all-in-one');
  const [justApplied, setJustApplied] = useState(false);

  const selectedPreset =
    SENSOR_CONFIG_PRESETS.find((p) => p.id === selectedId) ?? SENSOR_CONFIG_PRESETS[0];

  const isSelectedApplied = activePresetId === selectedPreset.id;
  const conflicts = findPortConflicts(calibration);
  const analogWarnings = findAnalogPortWarnings(calibration);

  const displayPorts = isSelectedApplied
    ? {
        ultrasonicPort: calibration.ultrasonicPort,
        linePort: calibration.linePort,
        lightPort: calibration.lightPort,
        lightRightPort: calibration.lightRightPort ?? 0,
        soundPort: calibration.soundPort ?? 4,
        extLedPort: calibration.extLedPort ?? 0,
      }
    : selectedPreset.ports;

  const occupants = getPortOccupants(displayPorts);

  const handleApply = () => {
    onUpdateCalibration({
      ultrasonicPort: selectedPreset.ports.ultrasonicPort,
      linePort: selectedPreset.ports.linePort,
      lightPort: selectedPreset.ports.lightPort,
      lightRightPort: selectedPreset.ports.lightRightPort,
      soundPort: selectedPreset.ports.soundPort,
      extLedPort: selectedPreset.ports.extLedPort,
    });
    setJustApplied(true);
    window.setTimeout(() => setJustApplied(false), 1800);
  };

  // Layout coordinates for the 4 RJ25 ports on the mCore SVG diagram
  const portSpecs: Array<{
    port: 1 | 2 | 3 | 4;
    side: 'left' | 'right';
    boardX: number;
    boardY: number;
    cardX: number;
    cardY: number;
  }> = [
    { port: 1, side: 'left', boardX: 162, boardY: 78, cardX: 8, cardY: 44 },
    { port: 2, side: 'left', boardX: 162, boardY: 164, cardX: 8, cardY: 140 },
    { port: 3, side: 'right', boardX: 358, boardY: 78, cardX: 392, cardY: 44 },
    { port: 4, side: 'right', boardX: 358, boardY: 164, cardX: 392, cardY: 140 },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* Warning if Black-tag analog Light/Sound sensor is plugged into digital-only Port 1 or 2 */}
      {analogWarnings.length > 0 && (
        <div className="rounded-2xl bg-[#fff7ed] border-2 border-[#fb923c] p-3 text-xs font-bold text-[#9a3412] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#ea580c]" />
          <div>
            <strong>Hardware Port Rule (mCore Analog Ports ⚫):</strong>{' '}
            {analogWarnings.join(' ')}
          </div>
        </div>
      )}

      {/* Port conflict banner if user manually set two sensors to the same RJ25 port */}
      {conflicts.length > 0 && (
        <div className="rounded-2xl bg-[#fff1f2] border-2 border-[#fda4af] p-3 text-xs font-bold text-[#be123c] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Port conflict detected:</strong>{' '}
            {conflicts.map((c) => `Port ${c.port} has both ${c.sensors.join(' & ')}`).join('; ')}.
            Pick a preset below or assign each sensor to its own RJ25 port!
          </div>
        </div>
      )}

      {/* Preset Selector Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {SENSOR_CONFIG_PRESETS.map((preset) => {
          const isViewing = preset.id === selectedPreset.id;
          const isActive = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSelectedId(preset.id)}
              className={`rounded-2xl border-2 p-2.5 text-left transition flex flex-col gap-0.5 ${
                isViewing
                  ? 'border-[#7c68d8] bg-[#f5f2ff] shadow-xs'
                  : 'border-[#eee6dc] bg-white hover:border-[#c4b5fd]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-lg leading-none">{preset.icon}</span>
                {isActive ? (
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-[#d1fae5] text-[#065f46]">
                    ✓ Active
                  </span>
                ) : (
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#f3f0ff] text-[#5643c7]">
                    {preset.badge}
                  </span>
                )}
              </div>
              <div className="text-xs font-black text-[#25304a] leading-tight mt-0.5">
                {preset.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* Visual mCore RJ25 Wiring Diagram (SVG) */}
      <div className="rounded-3xl border-2 border-[#dbeafe] bg-gradient-to-b from-[#f8fbff] to-[#eef6ff] p-3">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <div className="flex items-center gap-1.5">
            <Plug className="w-4 h-4 text-[#2563eb]" />
            <span className="text-xs font-black text-[#1e3a8a]">
              {selectedPreset.icon} {selectedPreset.name} — mCore Wiring Diagram
            </span>
          </div>
          <span className="text-[11px] font-bold text-[#475569]">
            {displayPorts.lightRightPort >= 1
              ? `☀️ Dual Light: Left P${displayPorts.lightPort} + Right P${displayPorts.lightRightPort}`
              : displayPorts.lightPort === 6
                ? '☀️ Using Onboard Light Sensor (Port 6)'
                : `☀️ Using External Light Sensor (Port ${displayPorts.lightPort})`}
          </span>
        </div>

        <svg
          viewBox="0 0 520 232"
          className="w-full h-auto select-none"
          role="img"
          aria-label={`mBot mCore wiring diagram for ${selectedPreset.name}`}
        >
          {/* mCore Blue PCB */}
          <rect
            x="162"
            y="24"
            width="196"
            height="184"
            rx="16"
            fill="#1d74d8"
            stroke="#1e40af"
            strokeWidth="3"
          />
          <rect
            x="170"
            y="32"
            width="180"
            height="168"
            rx="11"
            fill="#2584eb"
            stroke="#60a5fa"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />

          {/* Top USB & Power Switch */}
          <rect x="206" y="14" width="38" height="16" rx="4" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
          <text x="225" y="25" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1e293b">
            USB
          </text>
          <rect x="274" y="14" width="44" height="16" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <text x="296" y="25" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#f8fafc">
            ON/OFF
          </text>

          {/* Center mCore Label & Onboard Components */}
          <text x="260" y="62" textAnchor="middle" fontSize="13" fontWeight="900" fill="#ffffff">
            mCore Board
          </text>
          <text x="260" y="76" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#dbeafe">
            mBot v1 (RJ25 Ports 1–4)
          </text>

          {/* Onboard 2x RGB LEDs + Buzzer */}
          <circle cx="232" cy="96" r="8" fill="#fef08a" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="288" cy="96" r="8" fill="#fef08a" stroke="#f59e0b" strokeWidth="2" />
          <text x="260" y="100" textAnchor="middle" fontSize="8" fontWeight="800" fill="#ffffff">
            LEDs
          </text>

          {/* Onboard Light Sensor (Port 6) */}
          <rect
            x="206"
            y="112"
            width="108"
            height="28"
            rx="8"
            fill={displayPorts.lightPort === 6 ? '#fef3c7' : '#1e64b8'}
            stroke={displayPorts.lightPort === 6 ? '#f59e0b' : '#93c5fd'}
            strokeWidth="1.8"
          />
          <text
            x="260"
            y="124"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="900"
            fill={displayPorts.lightPort === 6 ? '#92400e' : '#dbeafe'}
          >
            ☀️ Onboard Light (P6)
          </text>
          <text
            x="260"
            y="135"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="800"
            fill={displayPorts.lightPort === 6 ? '#b45309' : '#bfdbfe'}
          >
            {displayPorts.lightPort === 6 ? 'ACTIVE' : 'Using External Light'}
          </text>

          {/* Bluetooth Module indicator */}
          <rect x="218" y="148" width="84" height="22" rx="6" fill="#312e81" stroke="#a5b4fc" strokeWidth="1.2" />
          <text x="260" y="162" textAnchor="middle" fontSize="8" fontWeight="800" fill="#e0e7ff">
            📶 Bluetooth
          </text>

          {/* Bottom M1 & M2 Motor Plugs */}
          <rect x="192" y="196" width="54" height="20" rx="5" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          <text x="219" y="209" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#0f172a">
            M1 Left
          </text>
          <rect x="274" y="196" width="54" height="20" rx="5" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          <text x="301" y="209" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#0f172a">
            M2 Right
          </text>

          {/* 4 RJ25 Ports, Cables, and Connected Sensor Cards */}
          {portSpecs.map(({ port, side, boardX, boardY, cardX, cardY }) => {
            const list = occupants[port];
            const primary = list[0];
            const isLeft = side === 'left';
            const plugX = isLeft ? boardX - 10 : boardX - 18;
            const cableStartX = isLeft ? boardX - 10 : boardX + 10;
            const cableEndX = isLeft ? cardX + 120 : cardX;
            const cableEndY = cardY + 26;
            const midX = (cableStartX + cableEndX) / 2;

            return (
              <g key={port}>
                {/* RJ25 Socket on mCore edge */}
                <rect
                  x={plugX}
                  y={boardY - 14}
                  width="28"
                  height="28"
                  rx="5"
                  fill="#0f172a"
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                />
                <text
                  x={plugX + 14}
                  y={boardY + 1}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="900"
                  fill="#f8fafc"
                >
                  P{port}
                </text>
                <text
                  x={plugX + 14}
                  y={boardY + 10}
                  textAnchor="middle"
                  fontSize="6.5"
                  fontWeight="800"
                  fill={port >= 3 ? '#fde047' : '#94a3b8'}
                >
                  {port >= 3 ? 'ANA⚫' : 'DIG'}
                </text>

                {/* RJ25 Cable */}
                <path
                  d={`M ${cableStartX} ${boardY} C ${midX} ${boardY}, ${midX} ${cableEndY}, ${cableEndX} ${cableEndY}`}
                  fill="none"
                  stroke={primary ? primary.wireColor : '#cbd5e1'}
                  strokeWidth={primary ? 4 : 2}
                  strokeDasharray={primary ? undefined : '4 4'}
                  strokeLinecap="round"
                />

                {/* Sensor Module Card */}
                <rect
                  x={cardX}
                  y={cardY}
                  width="120"
                  height="52"
                  rx="11"
                  fill={primary ? primary.bgColor : '#ffffff'}
                  stroke={primary ? primary.wireColor : '#cbd5e1'}
                  strokeWidth={primary ? 2.2 : 1.5}
                />
                {primary ? (
                  <>
                    <text x={cardX + 60} y={cardY + 20} textAnchor="middle" fontSize="14">
                      {primary.icon}
                    </text>
                    <text
                      x={cardX + 60}
                      y={cardY + 35}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="900"
                      fill="#1e293b"
                    >
                      {primary.shortLabel}
                    </text>
                    <text
                      x={cardX + 60}
                      y={cardY + 46}
                      textAnchor="middle"
                      fontSize="8"
                      fontWeight="800"
                      fill="#475569"
                    >
                      Port {port}
                    </text>
                  </>
                ) : (
                  <>
                    <text
                      x={cardX + 60}
                      y={cardY + 24}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="800"
                      fill="#94a3b8"
                    >
                      Port {port} Free
                    </text>
                    <text
                      x={cardX + 60}
                      y={cardY + 38}
                      textAnchor="middle"
                      fontSize="8"
                      fontWeight="700"
                      fill="#cbd5e1"
                    >
                      Nothing plugged in
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Step-by-Step Wiring Instructions */}
      <div className="rounded-2xl bg-[#fbf8f4] border border-[#e5dcd2] p-3.5 flex flex-col gap-2.5 text-xs">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <div className="font-black text-sm text-[#25304a]">
              {selectedPreset.icon} {selectedPreset.name}
            </div>
            <p className="text-[11px] font-bold text-[#6d7891] mt-0.5">
              <strong>Best for:</strong> {selectedPreset.bestFor}
            </p>
          </div>
          <button
            type="button"
            onClick={handleApply}
            className={`px-3.5 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 transition shrink-0 ${
              isSelectedApplied || justApplied
                ? 'bg-[#10b981] text-white'
                : 'bg-[#7c68d8] hover:bg-[#6450c4] text-white shadow-xs'
            }`}
          >
            {justApplied ? (
              <>
                <Check className="w-4 h-4" /> Applied!
              </>
            ) : isSelectedApplied ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Currently Active
              </>
            ) : (
              <>✨ Apply This Configuration</>
            )}
          </button>
        </div>

        <div>
          <div className="font-black text-[#25304a] mb-1">🧰 Parts Needed:</div>
          <div className="flex flex-wrap gap-1.5">
            {selectedPreset.partsNeeded.map((item) => (
              <span
                key={item}
                className="px-2 py-0.5 rounded-lg bg-white border border-[#e5dcd2] text-[11px] font-bold text-[#334155]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <div>
          <div className="font-black text-[#25304a] mb-1">🔌 Step-by-Step Plugging Instructions:</div>
          <ol className="list-decimal list-inside space-y-1 text-[11.5px] font-bold text-[#334155] leading-relaxed">
            {selectedPreset.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      {/* mCore Hardware Port Rules & Light/Sound Troubleshooting Guide */}
      <div className="rounded-2xl bg-[#f0f9ff] border-2 border-[#bae6fd] p-3.5 flex flex-col gap-2 text-xs">
        <div className="font-black text-[#0c4a6e] text-[13px]">
          📖 mCore Port Colour Rule &amp; Sensor Troubleshooting
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold text-[#1e3a5f]">
          <div className="rounded-xl bg-white/90 border border-[#bae6fd] p-2.5">
            <div className="font-black text-[#0369a1] mb-1">
              🔵🟡 Ports 1 &amp; 2 — Digital Only (DIG)
            </div>
            <p className="leading-relaxed">
              Use for <strong>Yellow / Blue / White</strong> modules: <strong>👀 Ultrasonic Eyes</strong>,{' '}
              <strong>〰️ Line Follower</strong>, and <strong>💡 4-LED RGB Strip</strong>. They have{' '}
              <em>no analog pin</em>, so Black-tag Light/Sound sensors will not read here.
            </p>
          </div>
          <div className="rounded-xl bg-white/90 border border-[#fde68a] p-2.5">
            <div className="font-black text-[#92400e] mb-1">
              ⚫ Ports 3 &amp; 4 — Analog + Digital (ANA⚫)
            </div>
            <p className="leading-relaxed">
              <strong>Required</strong> for <strong>Black-tag</strong> analog sensors:{' '}
              <strong>☀️ External Me Light Sensor</strong> and <strong>🎤 Me Sound Sensor</strong>.
              (Built-in Onboard Light Sensor is always <strong>Port 6</strong>.)
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-white/90 border border-[#bae6fd] p-2.5 text-[11px] font-bold text-[#334155]">
          <div className="font-black text-[#0c4a6e] mb-1">
            🔎 Light Sensor Not Changing When Dark? Check These 3 Things:
          </div>
          <ol className="list-decimal list-inside space-y-1 leading-relaxed">
            <li>
              <strong>Check the RJ25 port:</strong> External Me Light Sensor must be in{' '}
              <strong>Port 3 or Port 4</strong> (never Port 1 or 2).
            </li>
            <li>
              <strong>Match the app setting:</strong> Tap <em>Apply This Configuration</em> above (or check{' '}
              <em>Connect &amp; Parent Setup → Left / Main Light</em>). If set to{' '}
              <strong>Port 6 (Onboard)</strong>, cover the tiny clear dome right on top of the blue mCore board!
            </li>
            <li>
              <strong>Watch out for mBot&apos;s own LEDs:</strong> The onboard Light Sensor sits right beside
              mBot&apos;s two bright top LEDs — cup a finger closely over the clear dome (or turn LEDs off) and
              use <strong>🎛️ Tune Sensors → Auto-Tune to Room</strong>.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};
