import React, { useEffect, useState } from 'react';
import { Bluetooth, CheckCircle2, Download, Plug, Settings, Upload, Usb, Volume2, Wrench, X } from 'lucide-react';
import { MbotHardwareDriver } from '../lib/mbotHardware';
import { listEnglishVoices, speakUkAloud } from '../lib/soundAndSpeech';
import { SensorWiringGuide } from './SensorWiringGuide';
import { SensorTunerPanel } from './SensorTunerPanel';
import type { ConnectionMode, LiveBotState, MbotCalibration, UserProgress } from '../types';

interface ConnectionModalProps {
  isOpen: boolean;
  view?: 'connect' | 'wiring';
  onChangeView?: (view: 'connect' | 'wiring') => void;
  onClose: () => void;
  hardware: MbotHardwareDriver;
  connectionMode: ConnectionMode;
  deviceLabel: string;
  botState: LiveBotState;
  calibration: MbotCalibration;
  onUpdateCalibration: (patch: Partial<MbotCalibration>) => void;
  progress: UserProgress;
  onImportProgress: (next: UserProgress) => void;
}

export const ConnectionModal: React.FC<ConnectionModalProps> = ({
  isOpen,
  view = 'connect',
  onChangeView,
  onClose,
  hardware,
  connectionMode,
  deviceLabel,
  botState,
  calibration,
  onUpdateCalibration,
  progress,
  onImportProgress,
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<'usb' | 'ble' | null>(null);
  const [localView, setLocalView] = useState<'connect' | 'wiring'>(view);
  const [showParentSettings, setShowParentSettings] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => listEnglishVoices());

  const modalView = onChangeView ? view : localView;
  const setModalView = onChangeView ?? setLocalView;

  useEffect(() => {
    if (!isOpen) return;
    const sync = () => setVoices(listEnglishVoices());
    sync();
    window.speechSynthesis?.addEventListener?.('voiceschanged', sync);
    return () => {
      window.speechSynthesis?.removeEventListener?.('voiceschanged', sync);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleUsb = async () => {
    setErrorMsg(null);
    setBusy('usb');
    try {
      await hardware.connectUsb();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/cancelled|chosen/i.test(msg)) {
        setErrorMsg(msg);
      }
    } finally {
      setBusy(null);
    }
  };

  const handleBluetooth = async (acceptAll = false) => {
    setErrorMsg(null);
    setBusy('ble');
    try {
      await hardware.connectBluetooth(acceptAll);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/cancelled|chosen/i.test(msg)) {
        setErrorMsg(msg);
      }
    } finally {
      setBusy(null);
    }
  };

  const testForwardPulse = async () => {
    if (connectionMode === 'disconnected') return;
    await hardware.setMotors(140, 140);
    window.setTimeout(() => {
      void hardware.setMotors(0, 0);
    }, 550);
  };

  const testTurn90 = async () => {
    if (connectionMode === 'disconnected') return;
    const sec = calibration.turn90Seconds ?? 0.55;
    await hardware.setMotors(155, -155);
    window.setTimeout(() => {
      void hardware.setMotors(0, 0);
    }, Math.round(sec * 1000));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border-2 border-[#eee6dc] max-w-2xl w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <img
              src="./toys/octy.gif"
              alt="Octy"
              className="w-12 h-12 rounded-2xl bg-[#f3f0ff] p-1"
            />
            <div>
              <h2 className="text-xl font-black text-[#25304a]">
                {modalView === 'wiring'
                  ? `${calibration.botName} Sensor Wiring & Configurations`
                  : `Connect ${calibration.botName} on Chromebook`}
              </h2>
              <p className="text-xs font-bold text-[#6d7891]">
                {modalView === 'wiring'
                  ? 'Pick a sensor setup below for visual mCore wiring diagrams & plugging steps!'
                  : 'Works wirelessly over Bluetooth OR plugged in with the USB cable!'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#f8f5f0] hover:bg-[#eee6dc] text-[#25304a]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Mode Switcher: Connect vs Sensor Wiring Guide */}
        <div className="grid grid-cols-2 gap-2 mb-4 p-1 rounded-2xl bg-[#f5f2ed] border border-[#e7dfd5]">
          <button
            type="button"
            onClick={() => setModalView('connect')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
              modalView === 'connect'
                ? 'bg-white text-[#25304a] shadow-xs'
                : 'text-[#6d7891] hover:text-[#25304a]'
            }`}
          >
            <Bluetooth className="w-3.5 h-3.5 text-[#7c68d8]" />
            Connect &amp; Parent Setup
          </button>
          <button
            type="button"
            onClick={() => setModalView('wiring')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
              modalView === 'wiring'
                ? 'bg-white text-[#25304a] shadow-xs'
                : 'text-[#6d7891] hover:text-[#25304a]'
            }`}
          >
            <Plug className="w-3.5 h-3.5 text-[#2563eb]" />
            Sensor Wiring &amp; Diagrams
          </button>
        </div>

        {modalView === 'wiring' ? (
          <SensorWiringGuide
            calibration={calibration}
            onUpdateCalibration={onUpdateCalibration}
          />
        ) : (
          <>

        {/* Active Connection Status */}
        {connectionMode !== 'disconnected' && (
          <div className="mb-4 rounded-2xl bg-[#e6faf3] border-2 border-[#34d399] p-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-sm font-black text-[#065f46]">
              <CheckCircle2 className="w-5 h-5 text-[#10b981]" />
              <span>
                Connected via {connectionMode === 'bluetooth' ? 'Bluetooth' : 'USB Cable'} ({deviceLabel})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={testForwardPulse}
                className="px-3 py-1.5 rounded-xl bg-white text-[#065f46] border border-[#34d399] text-xs font-extrabold"
              >
                🚗 Test Forward Bump
              </button>
              <button
                type="button"
                onClick={() => hardware.disconnect()}
                className="px-3 py-1.5 rounded-xl bg-[#fee2e2] text-[#b91c1c] text-xs font-extrabold"
              >
                Disconnect
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-2xl bg-[#fff1f2] border-2 border-[#fda4af] p-3 text-xs font-bold text-[#be123c]">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Two Big Chromebook Connection Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-3">
          <div className="rounded-3xl border-2 border-[#c4b5fd] bg-[#f7f5ff] p-4 flex flex-col justify-between gap-3">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => handleBluetooth(false)}
              className="text-left flex flex-col gap-3 hover:opacity-90 transition"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#7c68d8] text-white flex items-center justify-center">
                <Bluetooth className="w-6 h-6" />
              </div>
              <div>
                <div className="font-black text-base text-[#25304a]">
                  {busy === 'ble' ? 'Searching Bluetooth...' : '1. Wireless Bluetooth'}
                </div>
                <p className="text-xs font-bold text-[#6d7891] mt-1 leading-relaxed">
                  Unplug USB, switch mBot ON (blue LED blinks), click here, and pick{' '}
                  <strong>Makeblock_LE</strong> or <strong>mBot</strong>.
                </p>
              </div>
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => handleBluetooth(true)}
              className="w-full py-1.5 px-3 rounded-xl bg-white border border-[#c4b5fd] text-[#5643c7] text-[11px] font-extrabold hover:bg-[#ede8ff] transition"
            >
              🔍 Not listed? Show All Nearby Bluetooth Devices
            </button>
          </div>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleUsb}
            className="rounded-3xl border-2 border-[#9bc9f5] bg-[#eef7ff] hover:bg-[#dfeeff] p-4 text-left flex flex-col justify-between gap-3 transition"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#3898ec] text-white flex items-center justify-center">
              <Usb className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-base text-[#25304a]">
                {busy === 'usb' ? 'Opening USB Port...' : '2. USB Cable'}
              </div>
              <p className="text-xs font-bold text-[#6d7891] mt-1 leading-relaxed">
                Plug the USB cable into your Chromebook, turn mBot&apos;s power switch ON for motors, and choose{' '}
                <strong>USB2.0-Serial</strong>.
              </p>
            </div>
          </button>
        </div>

        {/* Expandable Parent & Firmware Helper */}
        <div className="border-t border-[#eee6dc] pt-3">
          <button
            type="button"
            onClick={() => setShowParentSettings((s) => !s)}
            className="text-xs font-extrabold text-[#5643c7] flex items-center gap-1.5 hover:underline"
          >
            <Settings className="w-4 h-4" />
            {showParentSettings
              ? 'Hide Parent Setup, Wheel Direction Fix & Firmware Tips'
              : 'Parent Corner: Wheel Direction Calibration, Sensor Ports & Firmware Help'}
          </button>

          {showParentSettings && (
            <div className="mt-3 rounded-2xl bg-[#fbf8f4] border border-[#e5dcd2] p-4 flex flex-col gap-3 text-xs">
              <div>
                <h4 className="font-black text-[#25304a] flex items-center gap-1.5 mb-1.5">
                  <Wrench className="w-3.5 h-3.5 text-[#7c68d8]" />
                  Wheel Wiring Calibration (if mBot spins or reverses instead of driving forward)
                </h4>
                <div className="flex items-center gap-3 flex-wrap font-bold text-[#25304a]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={calibration.swapMotors}
                      onChange={(e) => onUpdateCalibration({ swapMotors: e.target.checked })}
                    />
                    Swap M1 / M2 Ports
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={calibration.invertLeft}
                      onChange={(e) => onUpdateCalibration({ invertLeft: e.target.checked })}
                    />
                    Flip Left Wheel
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={calibration.invertRight}
                      onChange={(e) => onUpdateCalibration({ invertRight: e.target.checked })}
                    />
                    Flip Right Wheel
                  </label>
                </div>
              </div>

              <div className="pt-2 border-t border-[#ebe2d8] flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-bold text-[#25304a]">
                    📐 90° Right-Angle Turn Calibration:{' '}
                    <span className="text-[#5643c7] font-black">
                      {(calibration.turn90Seconds ?? 0.55).toFixed(2)}s
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={connectionMode === 'disconnected'}
                    onClick={testTurn90}
                    className="px-2.5 py-1 rounded-lg bg-[#f3f0ff] border border-[#c4b5fd] text-[#5643c7] disabled:opacity-45 font-extrabold text-xs hover:bg-[#e5deff]"
                  >
                    ↪️ Test 90° Turn
                  </button>
                </div>
                <input
                  type="range"
                  aria-label="90 degree turn duration in seconds"
                  min={0.15}
                  max={1.2}
                  step={0.05}
                  value={calibration.turn90Seconds ?? 0.55}
                  onChange={(e) =>
                    onUpdateCalibration({ turn90Seconds: Number(e.target.value) })
                  }
                  className="w-full accent-[#7c68d8]"
                />
                <p className="text-[11px] text-[#6d7891]">
                  Smooth floors turn faster than thick carpet! Lower this if mBot turns past 90°, or raise it if it turns too little—every &ldquo;~90°&rdquo; turn block automatically uses this time on your real mBot.
                </p>
              </div>

              <div className="pt-2 border-t border-[#ebe2d8]">
                <SensorTunerPanel
                  calibration={calibration}
                  botState={botState}
                  isConnectedHardware={connectionMode !== 'disconnected'}
                  onUpdateCalibration={onUpdateCalibration}
                  compact
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#ebe2d8]">
                <label className="font-bold text-[#25304a] flex flex-col gap-1">
                  Commander Name
                  <input
                    type="text"
                    value={calibration.commanderName}
                    onChange={(e) =>
                      onUpdateCalibration({ commanderName: e.target.value || 'Ilse' })
                    }
                    className="bg-white rounded-lg px-2 py-1 border border-[#dfd5c9] font-extrabold"
                  />
                </label>
                <label className="font-bold text-[#25304a] flex flex-col gap-1">
                  Ultrasonic Port
                  <select
                    value={calibration.ultrasonicPort}
                    onChange={(e) =>
                      onUpdateCalibration({ ultrasonicPort: Number(e.target.value) })
                    }
                    className="bg-white rounded-lg px-2 py-1 border border-[#dfd5c9] font-extrabold"
                  >
                    <option value={0}>Unplugged (Off)</option>
                    {[1, 2, 3, 4].map((p) => (
                      <option key={p} value={p}>
                        Port {p} {p === 3 ? '(Standard)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="font-bold text-[#25304a] flex flex-col gap-1">
                  Line Sensor Port
                  <select
                    value={calibration.linePort}
                    onChange={(e) =>
                      onUpdateCalibration({ linePort: Number(e.target.value) })
                    }
                    className="bg-white rounded-lg px-2 py-1 border border-[#dfd5c9] font-extrabold"
                  >
                    <option value={0}>Unplugged (Off)</option>
                    {[1, 2, 3, 4].map((p) => (
                      <option key={p} value={p}>
                        Port {p} {p === 2 ? '(Standard)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="font-bold text-[#25304a] flex flex-col gap-1">
                  🎤 Sound Sensor Port
                  <select
                    value={calibration.soundPort ?? 4}
                    onChange={(e) =>
                      onUpdateCalibration({ soundPort: Number(e.target.value) })
                    }
                    className="bg-white rounded-lg px-2 py-1 border border-[#dfd5c9] font-extrabold"
                  >
                    <option value={0}>Unplugged (Off)</option>
                    {[1, 2, 3, 4].map((p) => (
                      <option key={p} value={p}>
                        Port {p} {p === 4 ? '(Add-on)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="font-bold text-[#25304a] flex flex-col gap-1">
                  ☀️ Left / Main Light
                  <select
                    value={calibration.lightPort}
                    onChange={(e) =>
                      onUpdateCalibration({ lightPort: Number(e.target.value) })
                    }
                    className="bg-white rounded-lg px-2 py-1 border border-[#dfd5c9] font-extrabold"
                  >
                    <option value={6}>Port 6 (Onboard)</option>
                    {[1, 2, 3, 4].map((p) => (
                      <option key={p} value={p}>
                        Port {p} (Add-on)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="font-bold text-[#25304a] flex flex-col gap-1">
                  🔦 Right Light (Dual)
                  <select
                    value={calibration.lightRightPort ?? 0}
                    onChange={(e) =>
                      onUpdateCalibration({ lightRightPort: Number(e.target.value) })
                    }
                    className="bg-white rounded-lg px-2 py-1 border border-[#dfd5c9] font-extrabold"
                  >
                    <option value={0}>None (Single Light)</option>
                    {[1, 2, 3, 4].map((p) => (
                      <option key={p} value={p}>
                        Port {p} (Right Light)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="font-bold text-[#25304a] flex flex-col gap-1">
                  💡 Add-On RGB LED
                  <select
                    value={calibration.extLedPort ?? 0}
                    onChange={(e) =>
                      onUpdateCalibration({ extLedPort: Number(e.target.value) })
                    }
                    className="bg-white rounded-lg px-2 py-1 border border-[#dfd5c9] font-extrabold"
                  >
                    <option value={0}>None (Onboard only)</option>
                    {[1, 2, 3, 4].map((p) => (
                      <option key={p} value={p}>
                        Port {p} (4-LED Strip)
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="pt-2 border-t border-[#ebe2d8] flex flex-col gap-1.5">
                <span className="font-bold text-[#25304a]">
                  🗣️ Storybook Read-Aloud Voice:
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    aria-label="Storybook Read-Aloud Voice"
                    value={calibration.preferredVoiceName || ''}
                    onChange={(e) =>
                      onUpdateCalibration({ preferredVoiceName: e.target.value })
                    }
                    className="flex-1 min-w-[200px] bg-white rounded-lg px-2.5 py-1.5 border border-[#dfd5c9] font-extrabold text-xs text-[#25304a]"
                  >
                    <option value="">✨ Auto (Best Natural UK Voice)</option>
                    {voices.map((v) => (
                      <option key={`${v.name}-${v.lang}`} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      speakUkAloud(
                        `Hi ${calibration.commanderName}! Chicky, Enid, Octy and Lamby are ready for a robotics adventure!`,
                        true,
                        calibration.preferredVoiceName || ''
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#f3f0ff] border border-[#c4b5fd] text-[#5643c7] font-extrabold text-xs flex items-center gap-1 hover:bg-[#e5deff]"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Test Voice
                  </button>
                </div>
                <p className="text-[11px] text-[#6d7891]">
                  Chromebook tip: Enable <strong>Settings → Accessibility → Text-to-Speech → Natural voices</strong> for the warmest offline UK voices!
                </p>
                <label className="flex items-center gap-2 text-xs font-extrabold text-[#25304a] cursor-pointer mt-1">
                  <input
                    type="checkbox"
                    checked={Boolean(calibration.readQuestionOnly)}
                    onChange={(e) =>
                      onUpdateCalibration({ readQuestionOnly: e.target.checked })
                    }
                  />
                  <span>📖 Question / Goal Only mode (only read out the mission goal, skip extra chatter &amp; story)</span>
                </label>
              </div>

              <div className="pt-2 border-t border-[#ebe2d8] flex items-center justify-between gap-2 flex-wrap">
                <span className="font-bold text-[#25304a]">
                  💾 Backup {calibration.commanderName}&apos;s Stars &amp; Saved Inventions:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob(
                        [JSON.stringify({ calibration, progress }, null, 2)],
                        { type: 'application/json' }
                      );
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${calibration.commanderName.toLowerCase()}-mbot-backup.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#dfd5c9] font-extrabold flex items-center gap-1 hover:border-[#7c68d8]"
                  >
                    <Download className="w-3.5 h-3.5" /> Save Backup
                  </button>
                  <label className="px-2.5 py-1 rounded-lg bg-white border border-[#dfd5c9] font-extrabold flex items-center gap-1 hover:border-[#7c68d8] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Restore
                    <input
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          try {
                            const parsed = JSON.parse(String(reader.result));
                            if (parsed?.progress && Array.isArray(parsed.progress.completedMissionIds)) {
                              onImportProgress(parsed.progress);
                            }
                            if (parsed?.calibration) {
                              onUpdateCalibration(parsed.calibration);
                            }
                          } catch {
                            setErrorMsg('Could not read backup JSON file.');
                          }
                        };
                        reader.readAsText(file);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="pt-2 border-t border-[#ebe2d8] text-[#4b5563] leading-relaxed">
                <strong className="text-[#25304a]">💡 Important Firmware Tip:</strong> Live USB &amp;
                Bluetooth control talks to Makeblock&apos;s standard <strong>Online Firmware</strong>{' '}
                (v06.01.107+). If mBot connects here but doesn&apos;t respond (for instance, if a standalone
                uploaded sketch replaced its firmware), plug mBot in via USB once at{' '}
                <span className="font-mono text-[#5643c7]">ide.mblock.cc</span>, select{' '}
                <strong>mBot → Setting → Update Firmware (Online Firmware)</strong>, and from then on both
                USB and wireless Bluetooth will work immediately here!
              </div>
            </div>
          )}
        </div>
          </>
        )}
      </div>
    </div>
  );
};
