import type { SfxKind } from '../types';

export const NOTE_FREQUENCIES: Record<string, { hz: number; label: string; color: string }> = {
  C4: { hz: 262, label: 'Do (C)', color: '#f46b87' },
  D4: { hz: 294, label: 'Re (D)', color: '#fb923c' },
  E4: { hz: 330, label: 'Mi (E)', color: '#facc15' },
  F4: { hz: 349, label: 'Fa (F)', color: '#4ade80' },
  G4: { hz: 392, label: 'Sol (G)', color: '#2dd4bf' },
  A4: { hz: 440, label: 'La (A)', color: '#60a5fa' },
  B4: { hz: 494, label: 'Ti (B)', color: '#a78bfa' },
  C5: { hz: 523, label: 'High Do!', color: '#f472b6' },
};

export const SFX_SEQUENCES: Record<
  SfxKind,
  { label: string; emoji: string; notes: Array<{ hz: number; ms: number }> }
> = {
  happyChirp: {
    label: 'Happy Chirp',
    emoji: '🐥',
    notes: [
      { hz: 523, ms: 110 },
      { hz: 659, ms: 110 },
      { hz: 784, ms: 180 },
    ],
  },
  siren: {
    label: 'Rescue Siren',
    emoji: '🚨',
    notes: [
      { hz: 660, ms: 220 },
      { hz: 440, ms: 220 },
      { hz: 660, ms: 220 },
      { hz: 440, ms: 220 },
    ],
  },
  victory: {
    label: 'Victory Fanfare',
    emoji: '🎺',
    notes: [
      { hz: 392, ms: 130 },
      { hz: 523, ms: 130 },
      { hz: 659, ms: 130 },
      { hz: 784, ms: 320 },
    ],
  },
  bark: {
    label: 'Guard Bark',
    emoji: '🐶',
    notes: [
      { hz: 220, ms: 110 },
      { hz: 160, ms: 90 },
      { hz: 240, ms: 120 },
    ],
  },
  lullaby: {
    label: 'Cosy Lullaby',
    emoji: '🌙',
    notes: [
      { hz: 330, ms: 240 },
      { hz: 392, ms: 240 },
      { hz: 330, ms: 340 },
    ],
  },
  boop: {
    label: 'Robot Boop',
    emoji: '🤖',
    notes: [
      { hz: 440, ms: 90 },
      { hz: 880, ms: 140 },
    ],
  },
};

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSimTone(hz: number, durationMs: number, enabled = true): void {
  if (!enabled || hz <= 0 || durationMs <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(hz, ctx.currentTime);

  const now = ctx.currentTime;
  const durSec = Math.min(2.5, durationMs / 1000);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.16, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durSec + 0.02);
}

export function speakUkAloud(text: string, enabled = true): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const cleanText = text.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim();
  if (!cleanText) return;
  const utter = new SpeechSynthesisUtterance(cleanText);
  const voices = window.speechSynthesis.getVoices() || [];
  const ukVoice =
    voices.find((v) => /^en-GB/i.test(v.lang) && /female|google|kate|serena|libby|sonia/i.test(v.name)) ||
    voices.find((v) => /^en-GB/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null;
  if (ukVoice) {
    utter.voice = ukVoice;
    utter.lang = ukVoice.lang;
  } else {
    utter.lang = 'en-GB';
  }
  utter.rate = 0.96;
  utter.pitch = 1.08;
  window.speechSynthesis.speak(utter);
}

export function stopUkSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
