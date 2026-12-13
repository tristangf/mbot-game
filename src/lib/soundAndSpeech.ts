import type { SfxKind, SongKind } from '../types';

export const NOTE_FREQUENCIES: Record<
  string,
  { hz: number; label: string; shortLabel: string; color: string }
> = {
  C4: { hz: 262, label: 'Do (C4)', shortLabel: 'Do', color: '#f46b87' },
  D4: { hz: 294, label: 'Re (D4)', shortLabel: 'Re', color: '#fb923c' },
  E4: { hz: 330, label: 'Mi (E4)', shortLabel: 'Mi', color: '#eab308' },
  F4: { hz: 349, label: 'Fa (F4)', shortLabel: 'Fa', color: '#22c55e' },
  G4: { hz: 392, label: 'Sol (G4)', shortLabel: 'Sol', color: '#14b8a6' },
  A4: { hz: 440, label: 'La (A4)', shortLabel: 'La', color: '#3b82f6' },
  B4: { hz: 494, label: 'Ti (B4)', shortLabel: 'Ti', color: '#8b5cf6' },
  C5: { hz: 523, label: 'High Do (C5)', shortLabel: 'Do⁺', color: '#ec4899' },
  D5: { hz: 587, label: 'High Re (D5)', shortLabel: 'Re⁺', color: '#f97316' },
  E5: { hz: 659, label: 'High Mi (E5)', shortLabel: 'Mi⁺', color: '#a855f7' },
  G5: { hz: 784, label: 'High Sol (G5)', shortLabel: 'Sol⁺', color: '#06b6d4' },
  REST: { hz: 0, label: '🤫 Rest (Pause)', shortLabel: 'Rest', color: '#94a3b8' },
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
  beepHorn: {
    label: 'Beep-Beep Horn',
    emoji: '📯',
    notes: [
      { hz: 494, ms: 150 },
      { hz: 0, ms: 60 },
      { hz: 494, ms: 220 },
    ],
  },
  drumRoll: {
    label: 'Marching Beat',
    emoji: '🥁',
    notes: [
      { hz: 196, ms: 100 },
      { hz: 196, ms: 100 },
      { hz: 262, ms: 200 },
    ],
  },
};

export const JUKEBOX_SONGS: Record<
  SongKind,
  {
    label: string;
    emoji: string;
    notes: Array<{ hz: number; ms: number; ledHex?: string }>;
  }
> = {
  littleLamb: {
    label: "Lamby's Little Lamb",
    emoji: '🐑',
    notes: [
      { hz: 330, ms: 240, ledHex: '#2dd4bf' },
      { hz: 294, ms: 240, ledHex: '#f46b87' },
      { hz: 262, ms: 240, ledHex: '#facc15' },
      { hz: 294, ms: 240, ledHex: '#f46b87' },
      { hz: 330, ms: 240, ledHex: '#2dd4bf' },
      { hz: 330, ms: 240, ledHex: '#2dd4bf' },
      { hz: 330, ms: 440, ledHex: '#7c68d8' },
    ],
  },
  twinkle: {
    label: 'Twinkle Little Star',
    emoji: '⭐',
    notes: [
      { hz: 262, ms: 230, ledHex: '#facc15' },
      { hz: 262, ms: 230, ledHex: '#facc15' },
      { hz: 392, ms: 230, ledHex: '#38bdf8' },
      { hz: 392, ms: 230, ledHex: '#38bdf8' },
      { hz: 440, ms: 230, ledHex: '#f46b87' },
      { hz: 440, ms: 230, ledHex: '#f46b87' },
      { hz: 392, ms: 450, ledHex: '#7c68d8' },
    ],
  },
  odeToJoy: {
    label: 'Ode to Joy Anthem',
    emoji: '🎻',
    notes: [
      { hz: 330, ms: 220, ledHex: '#f46b87' },
      { hz: 330, ms: 220, ledHex: '#fb923c' },
      { hz: 349, ms: 220, ledHex: '#facc15' },
      { hz: 392, ms: 220, ledHex: '#22c55e' },
      { hz: 392, ms: 220, ledHex: '#38bdf8' },
      { hz: 349, ms: 220, ledHex: '#7c68d8' },
      { hz: 330, ms: 220, ledHex: '#f46b87' },
      { hz: 294, ms: 380, ledHex: '#facc15' },
    ],
  },
  iceCreamVan: {
    label: 'Ice-Cream Van Jingle',
    emoji: '🍦',
    notes: [
      { hz: 523, ms: 180, ledHex: '#f46b87' },
      { hz: 659, ms: 180, ledHex: '#38bdf8' },
      { hz: 784, ms: 240, ledHex: '#facc15' },
      { hz: 659, ms: 180, ledHex: '#2dd4bf' },
      { hz: 523, ms: 340, ledHex: '#f46b87' },
    ],
  },
  happyBirthday: {
    label: 'Happy Birthday Tune',
    emoji: '🎂',
    notes: [
      { hz: 262, ms: 170, ledHex: '#f46b87' },
      { hz: 262, ms: 150, ledHex: '#facc15' },
      { hz: 294, ms: 300, ledHex: '#38bdf8' },
      { hz: 262, ms: 300, ledHex: '#2dd4bf' },
      { hz: 349, ms: 300, ledHex: '#7c68d8' },
      { hz: 330, ms: 480, ledHex: '#f46b87' },
    ],
  },
  spaceMarch: {
    label: 'Galaxy Robot March',
    emoji: '🚀',
    notes: [
      { hz: 392, ms: 280, ledHex: '#7c68d8' },
      { hz: 392, ms: 280, ledHex: '#7c68d8' },
      { hz: 392, ms: 280, ledHex: '#7c68d8' },
      { hz: 311, ms: 210, ledHex: '#ef4444' },
      { hz: 466, ms: 110, ledHex: '#38bdf8' },
      { hz: 392, ms: 420, ledHex: '#7c68d8' },
    ],
  },
};

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

let preferredVoiceName = '';
let cachedVoices: SpeechSynthesisVoice[] = [];

function scoreVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  let score = 0;

  if (lang.startsWith('en-gb')) score += 60;
  else if (lang.startsWith('en-au') || lang.startsWith('en-ie') || lang.startsWith('en-nz')) score += 35;
  else if (lang.startsWith('en')) score += 20;
  else return -1000;

  // Strongly prefer Neural / Natural / Google / Studio / Online voices
  if (/natural|neural|wavenet|studio|enhanced|premium/.test(name)) score += 50;
  if (/google uk english female/.test(name)) score += 45;
  else if (/google/.test(name)) score += 32;
  if (/libby|sonia|maisie|serena|kate|martha|samantha|ava|aria|jenny/.test(name)) score += 28;
  if (!v.localService) score += 12; // Cloud/neural voices in Chrome are typically much warmer
  if (/espeak|festival|mbrola|compact/.test(name)) score -= 60;
  return score;
}

function refreshVoiceCache(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const raw = window.speechSynthesis.getVoices() || [];
  if (raw.length > 0) {
    cachedVoices = raw;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoiceCache();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    refreshVoiceCache();
  });
}

export function setPreferredVoiceName(name?: string): void {
  preferredVoiceName = name || '';
}

export function listEnglishVoices(): SpeechSynthesisVoice[] {
  const all = refreshVoiceCache();
  return all
    .filter((v) => /^en/i.test(v.lang))
    .sort((a, b) => scoreVoice(b) - scoreVoice(a));
}

export function pickBestVoice(overrideName?: string): SpeechSynthesisVoice | null {
  const english = listEnglishVoices();
  if (english.length === 0) return null;
  const target = (overrideName ?? preferredVoiceName).trim();
  if (target) {
    const exact = english.find((v) => v.name === target);
    if (exact) return exact;
  }
  return english[0];
}

export function speakUkAloud(text: string, enabled = true, overrideVoiceName?: string): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const cleanText = text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\bIlse['’]s\b/gi, "Ill-see's")
    .replace(/\bIlse\b/gi, 'Ill-see')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleanText) return;

  const utter = new SpeechSynthesisUtterance(cleanText);
  const chosen = pickBestVoice(overrideVoiceName);
  if (chosen) {
    utter.voice = chosen;
    utter.lang = chosen.lang;
  } else {
    utter.lang = 'en-GB';
  }
  utter.rate = 0.96;
  utter.pitch = 1.0;
  window.speechSynthesis.speak(utter);
}

export function stopUkSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
