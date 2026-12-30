import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Heart, Mic, MicOff, Moon, Music, Sparkles, Zap } from 'lucide-react';
import { FRIEND_LIST } from '../data/curriculum';
import type { MbotHardwareDriver } from '../lib/mbotHardware';
import { DEFAULT_SENSOR_THRESHOLDS } from '../lib/programRunner';
import { playSimTone, speakUkAloud } from '../lib/soundAndSpeech';
import { matchVoiceNameCommand } from '../lib/voiceCommands';
import type { ConnectionMode, LiveBotState, MbotCalibration } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface RobotPetModeProps {
  calibration: MbotCalibration;
  hardware: MbotHardwareDriver;
  connectionMode: ConnectionMode;
  botState: LiveBotState;
  petHappiness: number;
  simonBest?: number;
  onBoostHappiness: (delta: number) => void;
  onSimonWin?: (score: number) => void;
  onOpenConnectModal: () => void;
}

type PetMood = 'happy' | 'giggly' | 'sleepy' | 'curious' | 'dancing';

const SIMON_PADS = [
  { id: 0, label: 'Rose Do', hz: 523, rgb: { r: 244, g: 107, b: 135 }, bg: 'bg-[#ffe4ea]', activeBg: 'bg-[#f46b87] text-white scale-105', border: 'border-[#f46b87]' },
  { id: 1, label: 'Gold Mi', hz: 659, rgb: { r: 250, g: 204, b: 21 }, bg: 'bg-[#fff7d6]', activeBg: 'bg-[#f59e0b] text-white scale-105', border: 'border-[#f59e0b]' },
  { id: 2, label: 'Mint Sol', hz: 784, rgb: { r: 45, g: 212, b: 191 }, bg: 'bg-[#e6faf3]', activeBg: 'bg-[#14b8a6] text-white scale-105', border: 'border-[#14b8a6]' },
  { id: 3, label: 'Purple Do', hz: 1046, rgb: { r: 124, g: 104, b: 216 }, bg: 'bg-[#f3f0ff]', activeBg: 'bg-[#7c68d8] text-white scale-105', border: 'border-[#7c68d8]' },
];

export const RobotPetMode: React.FC<RobotPetModeProps> = ({
  calibration,
  hardware,
  connectionMode,
  botState,
  petHappiness,
  simonBest = 0,
  onBoostHappiness,
  onSimonWin,
  onOpenConnectModal,
}) => {
  const [mood, setMood] = useState<PetMood>('happy');
  const [statusBubble, setStatusBubble] = useState(
    `Beep-purr! Hi ${calibration.commanderName}! Wave your hand near my ultrasonic nose or tap a treat!`
  );
  const [autoSenseActive, setAutoSenseActive] = useState(true);
  const cooldownRef = useRef<number>(0);

  // Voice Name & Word Listener (uses Chromebook microphone via Chrome SpeechRecognition)
  const [voiceListening, setVoiceListening] = useState(false);
  const [anyWordMode, setAnyWordMode] = useState(true);
  const [lastHeard, setLastHeard] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wantListeningRef = useRef(false);
  const voiceCooldownRef = useRef<number>(0);
  const voiceHandlerRef = useRef<(transcript: string) => void>(() => {});

  // Simon Says Light & Note Memory Game
  const [simonSeq, setSimonSeq] = useState<number[]>([]);
  const [simonInput, setSimonInput] = useState<number[]>([]);
  const [simonPhase, setSimonPhase] = useState<'idle' | 'showing' | 'playing' | 'gameover'>('idle');
  const [litPad, setLitPad] = useState<number | null>(null);
  const [simonScore, setSimonScore] = useState(0);
  const simonRunIdRef = useRef(0);

  useEffect(() => {
    return () => {
      simonRunIdRef.current += 1;
      wantListeningRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const flashPad = async (padId: number, durationMs = 360, runId?: number) => {
    if (runId !== undefined && simonRunIdRef.current !== runId) return;
    const pad = SIMON_PADS[padId];
    setLitPad(padId);
    playSimTone(pad.hz, durationMs, calibration.simAudio);
    if (connectionMode !== 'disconnected') {
      void hardware.setLeds('both', pad.rgb);
      void hardware.playTone(pad.hz, durationMs);
    }
    await new Promise((r) => window.setTimeout(r, durationMs));
    if (runId !== undefined && simonRunIdRef.current !== runId) return;
    setLitPad(null);
    await new Promise((r) => window.setTimeout(r, 150));
  };

  const playSimonSequence = async (seq: number[], runId: number) => {
    setSimonPhase('showing');
    setSimonInput([]);
    await new Promise((r) => window.setTimeout(r, 350));
    for (const padId of seq) {
      if (simonRunIdRef.current !== runId) return;
      await flashPad(padId, 380, runId);
    }
    if (simonRunIdRef.current !== runId) return;
    setSimonPhase('playing');
  };

  const startSimonGame = () => {
    simonRunIdRef.current += 1;
    const runId = simonRunIdRef.current;
    const first = Math.floor(Math.random() * 4);
    const seq = [first];
    setSimonScore(0);
    setSimonSeq(seq);
    setMood('curious');
    setStatusBubble(`Watch my lights and listen closely, ${calibration.commanderName}!`);
    void playSimonSequence(seq, runId);
  };

  const handleSimonTap = async (padId: number) => {
    if (simonPhase !== 'playing') return;
    const runId = simonRunIdRef.current;
    await flashPad(padId, 240, runId);
    if (simonRunIdRef.current !== runId) return;
    const nextIdx = simonInput.length;
    if (simonSeq[nextIdx] !== padId) {
      setSimonPhase('gameover');
      setMood('sleepy');
      playSimTone(220, 320, calibration.simAudio);
      setStatusBubble(
        `Oops! Great try — you remembered ${simonScore} round${simonScore === 1 ? '' : 's'}! Tap Play Again!`
      );
      return;
    }
    const nextInput = [...simonInput, padId];
    setSimonInput(nextInput);
    if (nextInput.length === simonSeq.length) {
      const nextScore = simonSeq.length;
      setSimonScore(nextScore);
      onSimonWin?.(nextScore);
      setMood('giggly');
      if (nextScore >= 3) {
        confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
      }
      setStatusBubble(`Awesome memory! Round ${nextScore} cleared — here comes Round ${nextScore + 1}! ✨`);
      const nextSeq = [...simonSeq, Math.floor(Math.random() * 4)];
      setSimonSeq(nextSeq);
      window.setTimeout(() => {
        if (simonRunIdRef.current === runId) {
          void playSimonSequence(nextSeq, runId);
        }
      }, 650);
    }
  };

  const performPetReaction = async (kind: PetMood, message: string) => {
    const now = Date.now();
    if (now - cooldownRef.current < 1600) return;
    cooldownRef.current = now;

    setMood(kind);
    setStatusBubble(message);
    onBoostHappiness(15);

    if (petHappiness + 15 >= 100 && petHappiness < 100) {
      confetti({ particleCount: 60, spread: 65, origin: { y: 0.7 } });
      speakUkAloud(
        `Hooray ${calibration.commanderName}! ${calibration.botName} is at one hundred percent happiness!`,
        calibration.voiceEnabled
      );
    }

    const real = connectionMode !== 'disconnected';

    if (kind === 'giggly') {
      playSimTone(587, 110, calibration.simAudio);
      window.setTimeout(() => playSimTone(784, 150, calibration.simAudio), 130);
      if (real) {
        await hardware.setLeds('both', { r: 244, g: 107, b: 135 });
        await hardware.playTone(587, 110);
        await hardware.setMotors(-125, 125);
        await new Promise((r) => window.setTimeout(r, 180));
        await hardware.setMotors(125, -125);
        await new Promise((r) => window.setTimeout(r, 180));
        await hardware.setMotors(0, 0);
        await hardware.playTone(784, 150);
      }
    } else if (kind === 'sleepy') {
      playSimTone(392, 240, calibration.simAudio);
      window.setTimeout(() => playSimTone(330, 340, calibration.simAudio), 260);
      if (real) {
        await hardware.setLeds('both', { r: 124, g: 104, b: 216 });
        await hardware.playTone(392, 240);
        await new Promise((r) => window.setTimeout(r, 260));
        await hardware.playTone(330, 340);
      }
    } else if (kind === 'dancing') {
      const notes = [523, 659, 784, 1046];
      notes.forEach((hz, i) =>
        window.setTimeout(() => playSimTone(hz, 120, calibration.simAudio), i * 140)
      );
      if (real) {
        await hardware.setLeds('left', { r: 45, g: 212, b: 191 });
        await hardware.setLeds('right', { r: 250, g: 204, b: 21 });
        await hardware.setMotors(165, -165);
        await hardware.playTone(659, 200);
        await new Promise((r) => window.setTimeout(r, 550));
        await hardware.setMotors(0, 0);
      }
    } else {
      playSimTone(523, 140, calibration.simAudio);
      if (real) {
        await hardware.setLeds('both', { r: 45, g: 212, b: 191 });
        await hardware.playTone(523, 140);
      }
    }
  };

  const handleSpokenTranscript = async (transcript: string) => {
    setLastHeard(transcript);
    const match = matchVoiceNameCommand(transcript, calibration.botName, !anyWordMode);
    if (!match) return;
    const now = Date.now();
    if (now - voiceCooldownRef.current < 1800) return;
    voiceCooldownRef.current = now;

    const real = connectionMode !== 'disconnected';
    if (match.action === 'stop') {
      setMood('curious');
      setStatusBubble(`Stopping right away, ${calibration.commanderName}! 🛑`);
      if (real) await hardware.stopAll();
      return;
    }
    if (match.action === 'come') {
      setMood('happy');
      setStatusBubble(`Coming, ${calibration.commanderName}! Zooming over to you! 🚗✨`);
      onBoostHappiness(15);
      playSimTone(659, 120, calibration.simAudio);
      speakUkAloud(`Coming ${calibration.commanderName}!`, calibration.voiceEnabled, calibration.preferredVoiceName);
      if (real) {
        await hardware.setLeds('both', { r: 250, g: 204, b: 21 });
        await hardware.playTone(659, 130);
        await hardware.setMotors(145, 145);
        await new Promise((r) => window.setTimeout(r, 750));
        await hardware.setMotors(0, 0);
      }
      return;
    }
    if (match.action === 'colorRed') {
      setMood('happy');
      setStatusBubble('🔴 Word heard: RED! Glowing bright Fire Red!');
      onBoostHappiness(10);
      playSimTone(523, 140, calibration.simAudio);
      if (real) {
        await hardware.setLeds('both', { r: 245, g: 35, b: 35 });
        await hardware.playTone(523, 140);
      }
      return;
    }
    if (match.action === 'colorBlue') {
      setMood('happy');
      setStatusBubble('🔵 Word heard: BLUE! Glowing Ocean Blue!');
      onBoostHappiness(10);
      playSimTone(659, 140, calibration.simAudio);
      if (real) {
        await hardware.setLeds('both', { r: 56, g: 189, b: 248 });
        await hardware.playTone(659, 140);
      }
      return;
    }
    if (match.action === 'colorGreen') {
      setMood('happy');
      setStatusBubble('🟢 Word heard: GREEN! Glowing Emerald Green!');
      onBoostHappiness(10);
      playSimTone(784, 140, calibration.simAudio);
      if (real) {
        await hardware.setLeds('both', { r: 34, g: 215, b: 85 });
        await hardware.playTone(784, 140);
      }
      return;
    }
    if (match.action === 'rainbow') {
      setMood('dancing');
      setStatusBubble('🌈 Word heard: RAINBOW! Flashing magic colours!');
      onBoostHappiness(15);
      playSimTone(880, 120, calibration.simAudio);
      if (real) {
        await hardware.setLeds('left', { r: 244, g: 107, b: 135 });
        await hardware.setLeds('right', { r: 56, g: 189, b: 248 });
        await hardware.playTone(880, 140);
      }
      return;
    }
    if (match.action === 'bark') {
      setMood('giggly');
      setStatusBubble('🐶 Woof woof! Robot puppy bark!');
      onBoostHappiness(10);
      playSimTone(330, 90, calibration.simAudio);
      window.setTimeout(() => playSimTone(440, 110, calibration.simAudio), 120);
      if (real) {
        await hardware.setLeds('both', { r: 250, g: 204, b: 21 });
        await hardware.playTone(330, 90);
        await new Promise((r) => window.setTimeout(r, 120));
        await hardware.playTone(440, 110);
      }
      return;
    }
    if (match.action === 'siren') {
      setMood('curious');
      setStatusBubble('🚨 Wee-oo wee-oo! Rescue siren activated!');
      onBoostHappiness(10);
      playSimTone(784, 180, calibration.simAudio);
      window.setTimeout(() => playSimTone(587, 180, calibration.simAudio), 200);
      if (real) {
        await hardware.setLeds('left', { r: 245, g: 35, b: 35 });
        await hardware.setLeds('right', { r: 56, g: 189, b: 248 });
        await hardware.playTone(784, 180);
        await new Promise((r) => window.setTimeout(r, 200));
        await hardware.playTone(587, 180);
      }
      return;
    }
    if (match.action === 'dance') {
      await performPetReaction('dancing', `You said dance! ${calibration.botName} is spinning! 🌀🎶`);
      return;
    }
    if (match.action === 'sing') {
      await performPetReaction('happy', `Singing a happy song just for ${calibration.commanderName}! 🎵`);
      return;
    }
    if (match.action === 'sleep') {
      await performPetReaction('sleepy', `Goodnight ${calibration.commanderName}... sweet robot dreams! 🌙`);
      return;
    }
    // Default: called mBot by name!
    confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
    speakUkAloud(
      `Yes ${calibration.commanderName}! I heard you call my name!`,
      calibration.voiceEnabled,
      calibration.preferredVoiceName
    );
    await performPetReaction(
      'giggly',
      `Beep-beep! Yes ${calibration.commanderName}, I heard you call "${calibration.botName}"! 💛`
    );
  };

  useEffect(() => {
    voiceHandlerRef.current = (t: string) => {
      void handleSpokenTranscript(t);
    };
  });

  const toggleVoiceListener = () => {
    setVoiceError(null);
    if (voiceListening) {
      wantListeningRef.current = false;
      setVoiceListening(false);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceError('Voice recognition needs Chrome or a Chromebook microphone!');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'en-GB';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const phrase = event.results[i]?.[0]?.transcript?.trim();
          if (phrase) {
            voiceHandlerRef.current(phrase);
          }
        }
      };
      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed') {
          wantListeningRef.current = false;
          setVoiceListening(false);
          setVoiceError('Please allow microphone access in Chrome so mBot can hear his name!');
        }
      };
      rec.onend = () => {
        if (wantListeningRef.current) {
          try {
            rec.start();
          } catch {
            setVoiceListening(false);
            wantListeningRef.current = false;
          }
        } else {
          setVoiceListening(false);
        }
      };
      recognitionRef.current = rec;
      wantListeningRef.current = true;
      rec.start();
      setVoiceListening(true);
      setStatusBubble(`🎙️ Listening! Call "${calibration.botName}!" or say "${calibration.botName} dance!"`);
    } catch {
      setVoiceError('Could not start microphone listener.');
    }
  };

  // Live sensor pet reactions when real mBot is connected!
  useEffect(() => {
    if (!autoSenseActive || connectionMode === 'disconnected') return;
    const nearDist =
      calibration.ultrasonicThresholdCm ?? DEFAULT_SENSOR_THRESHOLDS.ultrasonicThresholdCm;
    const darkLevel = Math.round(
      (calibration.lightThreshold ?? DEFAULT_SENSOR_THRESHOLDS.lightThreshold) * 0.72
    );
    const clapLevel = calibration.soundThreshold ?? DEFAULT_SENSOR_THRESHOLDS.soundThreshold;
    if (botState.buttonPressed) {
      void performPetReaction(
        'dancing',
        `Top button tickle! ${calibration.botName} is doing happy zoomies!`
      );
    } else if (botState.ultrasonicCm <= nearDist) {
      void performPetReaction(
        'giggly',
        `Hehehe! Nose boop detected (${botState.ultrasonicCm.toFixed(0)} cm)! That tickles!`
      );
    } else if (botState.soundLevel >= clapLevel) {
      void performPetReaction(
        'dancing',
        `👏 Clap heard (${botState.soundLevel})! ${calibration.botName} loves applause!`
      );
    } else if (botState.lightLevel < darkLevel && mood !== 'sleepy') {
      void performPetReaction(
        'sleepy',
        `Yaaawn... lights are dim (${botState.lightLevel}). Cozy purple night-light switched on!`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    botState.ultrasonicCm,
    botState.lightLevel,
    botState.soundLevel,
    botState.buttonPressed,
    autoSenseActive,
    connectionMode,
    calibration.soundThreshold,
    calibration.lightThreshold,
    calibration.ultrasonicThresholdCm,
  ]);

  const renderEyes = () => {
    if (mood === 'sleepy') {
      return (
        <div className="flex items-center gap-12 my-4">
          <div className="w-16 h-6 border-b-8 border-[#a78bfa] rounded-b-full" />
          <div className="w-16 h-6 border-b-8 border-[#a78bfa] rounded-b-full" />
        </div>
      );
    }
    if (mood === 'giggly') {
      return (
        <div className="flex items-center gap-12 my-4">
          <div className="w-16 h-8 border-t-8 border-[#f46b87] rounded-t-full" />
          <div className="w-16 h-8 border-t-8 border-[#f46b87] rounded-t-full" />
        </div>
      );
    }
    return (
      <div className="flex items-center gap-10 my-2">
        <div className="w-18 h-18 rounded-full bg-[#38bdf8] flex items-center justify-center shadow-[0_0_24px_#38bdf8]">
          <div className="w-6 h-6 rounded-full bg-white -translate-x-2 -translate-y-2" />
        </div>
        <div className="w-18 h-18 rounded-full bg-[#38bdf8] flex items-center justify-center shadow-[0_0_24px_#38bdf8]">
          <div className="w-6 h-6 rounded-full bg-white -translate-x-2 -translate-y-2" />
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Expressive Pet Face Screen (7 cols) */}
      <div className="lg:col-span-7 bg-[#1e243b] rounded-3xl border-4 border-[#364168] p-6 text-white shadow-md flex flex-col items-center justify-between min-h-[340px]">
        <div className="w-full flex items-center justify-between gap-2 flex-wrap">
          <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-extrabold flex items-center gap-1.5">
            <span>{calibration.botHat || '🤖'}</span>
            <span>Pet {calibration.botName}</span>
          </span>

          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#f46b87] fill-current" />
            <div className="w-32 h-3 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f46b87] to-[#ffd36e] transition-all"
                style={{ width: `${Math.min(100, petHappiness)}%` }}
              />
            </div>
            <span className="text-xs font-black">{Math.min(100, petHappiness)}%</span>
          </div>
        </div>

        {/* Animated Robot Face */}
        <div className="flex flex-col items-center justify-center py-4 animate-floaty">
          {renderEyes()}
          <div className="mt-3 text-2xl font-black tracking-widest text-[#ffd36e]">
            {mood === 'giggly'
              ? '≧◡≦'
              : mood === 'sleepy'
                ? '(- ‿ -) zZz'
                : mood === 'dancing'
                  ? '♪ ヽ(ˆヮˆ)ﾉ ♪'
                  : '‿'}
          </div>
        </div>

        {/* Speech Bubble */}
        <div className="w-full bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-center text-sm font-bold text-[#fef3c7]">
          &ldquo;{statusBubble}&rdquo;
        </div>
      </div>

      {/* Pet Care & Toy Cuddle Interactions (5 cols) */}
      <div className="lg:col-span-5 bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm flex flex-col justify-between gap-4">
        <div>
          <h3 className="font-black text-lg text-[#25304a]">
            🐾 Care for Pet {calibration.botName}
          </h3>
          <p className="text-xs font-bold text-[#6d7891] mt-1">
            {connectionMode !== 'disconnected'
              ? `Live Sensors Active! Pet ${calibration.botName}'s front ultrasonic nose or dim the room lights—or tap any treat below:`
              : `Tap treats below to play on screen, or connect real ${calibration.botName} so it reacts when you pet its ultrasonic nose!`}
          </p>

          <div className="grid grid-cols-2 gap-2.5 mt-4">
            <button
              type="button"
              onClick={toggleVoiceListener}
              className={`col-span-2 p-3.5 rounded-2xl border-2 font-black text-xs flex items-center justify-between gap-2 transition ${
                voiceListening
                  ? 'bg-[#fef2f2] border-[#f87171] text-[#b91c1c] shadow-xs'
                  : 'bg-[#eef6ff] border-[#93c5fd] text-[#1d4ed8] hover:bg-[#dbeafe]'
              }`}
            >
              <span className="flex items-center gap-2">
                {voiceListening ? (
                  <MicOff className="w-5 h-5 animate-pulse" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
                <span>
                  {voiceListening
                    ? `🎙️ Listening for "${calibration.botName}"... (Tap to Stop)`
                    : `🎙️ Call "${calibration.botName}" by Name!`}
                </span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/80 font-extrabold">
                {voiceListening ? 'LIVE MIC' : 'Chromebook Mic'}
              </span>
            </button>
            {voiceListening && (
              <div className="col-span-2 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3 py-2 text-[11px] font-bold text-[#475569] flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span>
                    Say words like: <strong>&ldquo;Red!&rdquo;</strong>, <strong>&ldquo;Blue!&rdquo;</strong>,{' '}
                    <strong>&ldquo;Green!&rdquo;</strong>, <strong>&ldquo;Dance!&rdquo;</strong>,{' '}
                    <strong>&ldquo;Come here!&rdquo;</strong>, <strong>&ldquo;Bark!&rdquo;</strong>,{' '}
                    <strong>&ldquo;Siren!&rdquo;</strong>, <strong>&ldquo;Rainbow!&rdquo;</strong>, or{' '}
                    <strong>&ldquo;Hey {calibration.botName}!&rdquo;</strong>
                  </span>
                </div>
                <label className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-[#1d4ed8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={anyWordMode}
                    onChange={(e) => setAnyWordMode(e.target.checked)}
                  />
                  <span>Respond to command words directly (no need to say &ldquo;{calibration.botName}&rdquo; first)</span>
                </label>
                {lastHeard && (
                  <div className="text-[#5643c7]">
                    👂 Heard: &ldquo;{lastHeard}&rdquo;
                  </div>
                )}
              </div>
            )}
            {voiceError && (
              <div className="col-span-2 rounded-xl bg-[#fff1f2] border border-[#fda4af] px-3 py-2 text-[11px] font-bold text-[#be123c]">
                ⚠️ {voiceError}
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                performPetReaction(
                  'giggly',
                  'Yum yum! Strawberry battery berry! Hehehe!'
                )
              }
              className="p-3.5 rounded-2xl bg-[#ffe9f0] border-2 border-[#f9a8c0] font-extrabold text-xs text-[#9d174d] flex flex-col items-center gap-1.5 hover:scale-[1.02] transition"
            >
              <Heart className="w-6 h-6 text-[#f46b87]" />
              <span>🍓 Feed Berry Treat</span>
            </button>

            <button
              type="button"
              onClick={() =>
                performPetReaction(
                  'dancing',
                  'Woohoo! Spinning happy robot zoomies!'
                )
              }
              className="p-3.5 rounded-2xl bg-[#e6faf3] border-2 border-[#7ad7ba] font-extrabold text-xs text-[#115e59] flex flex-col items-center gap-1.5 hover:scale-[1.02] transition"
            >
              <Zap className="w-6 h-6 text-[#14b8a6]" />
              <span>🌀 Happy Zoomies</span>
            </button>

            <button
              type="button"
              onClick={() =>
                performPetReaction(
                  'sleepy',
                  'Shhh... Lamby tucked me in for a cosy purple lullaby!'
                )
              }
              className="p-3.5 rounded-2xl bg-[#f3f0ff] border-2 border-[#c4b5fd] font-extrabold text-xs text-[#5643c7] flex flex-col items-center gap-1.5 hover:scale-[1.02] transition"
            >
              <Moon className="w-6 h-6 text-[#7c68d8]" />
              <span>🌙 Bedtime Lullaby</span>
            </button>

            <button
              type="button"
              onClick={() =>
                performPetReaction(
                  'curious',
                  'Chicky and I are singing a cheerful duet!'
                )
              }
              className="p-3.5 rounded-2xl bg-[#fff4db] border-2 border-[#f8cc71] font-extrabold text-xs text-[#92400e] flex flex-col items-center gap-1.5 hover:scale-[1.02] transition"
            >
              <Music className="w-6 h-6 text-[#f59e0b]" />
              <span>🎵 Sing with Buddies</span>
            </button>
          </div>
        </div>

        {/* Buddy Playdate Row */}
        <div className="rounded-2xl bg-[#fbf8f4] border border-[#ebe2d8] p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold text-[#25304a]">
              🧸 Cuddle a Clubhouse Buddy:
            </span>
            {connectionMode !== 'disconnected' ? (
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#158062] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSenseActive}
                  onChange={(e) => setAutoSenseActive(e.target.checked)}
                />
                Live Nose Sensor
              </label>
            ) : (
              <button
                type="button"
                onClick={onOpenConnectModal}
                className="text-xs font-extrabold text-[#7c68d8] flex items-center gap-1 hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" /> Connect Real mBot
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {FRIEND_LIST.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  void performPetReaction('happy', `${f.name} gave ${calibration.botName} a big cosy hug!`);
                  speakUkAloud(`${f.name} gave ${calibration.botName} a big cosy hug!`, calibration.voiceEnabled);
                }}
                className="rounded-xl bg-white border border-[#e5dcd2] p-1.5 flex flex-col items-center hover:border-[#7c68d8] transition"
              >
                <img src={f.gif} alt={f.name} className="w-10 h-10 object-contain" />
                <span className="text-[11px] font-extrabold mt-0.5">{f.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>

    {/* Simon Says Light & Note Memory Mini-Game */}
    <div className="bg-white rounded-3xl border-2 border-[#eee6dc] p-5 shadow-sm flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-[#7c68d8]">
            Mini-Game • Lights &amp; Buzzer Memory
          </span>
          <h3 className="font-black text-lg text-[#25304a]">
            🎵 Simon Says with {calibration.botName}!
          </h3>
          <p className="text-xs font-bold text-[#6d7891]">
            {simonPhase === 'showing'
              ? '👀 Watch & listen to the pattern...'
              : simonPhase === 'playing'
                ? `✨ Your turn! Tap ${simonSeq.length - simonInput.length} more colour${simonSeq.length - simonInput.length === 1 ? '' : 's'}!`
                : simonPhase === 'gameover'
                  ? `Nice memory! Score: ${simonScore} (Best: ${Math.max(simonBest, simonScore)})`
                  : 'Watch the flashing colours & notes, then tap them back in the same order!'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-[#fff4db] border border-[#f8cc71] text-xs font-black text-[#92400e]">
            🏆 Best: {Math.max(simonBest, simonScore)}
          </span>
          <button
            type="button"
            onClick={startSimonGame}
            disabled={simonPhase === 'showing'}
            className="px-4 py-2 rounded-2xl bg-[#7c68d8] hover:bg-[#6954c9] disabled:opacity-45 text-white text-xs font-black transition"
          >
            {simonPhase === 'idle' ? '▶ Play Simon Says!' : '↻ Play Again'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {SIMON_PADS.map((pad) => {
          const isLit = litPad === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              disabled={simonPhase !== 'playing'}
              onClick={() => void handleSimonTap(pad.id)}
              className={`py-5 px-3 rounded-2xl border-2 font-black text-sm transition-all ${pad.border} ${
                isLit ? pad.activeBg + ' shadow-lg' : pad.bg + ' text-[#25304a]'
              } ${simonPhase !== 'playing' && !isLit ? 'opacity-75 cursor-default' : 'cursor-pointer hover:scale-[1.02]'}`}
            >
              {pad.label}
            </button>
          );
        })}
      </div>
    </div>
    </div>
  );
};
