export type VoicePetAction =
  | 'greet'
  | 'dance'
  | 'sing'
  | 'sleep'
  | 'come'
  | 'stop'
  | 'colorRed'
  | 'colorBlue'
  | 'colorGreen'
  | 'rainbow'
  | 'bark'
  | 'siren';

export interface VoiceCommandMatch {
  action: VoicePetAction;
  matchedName: boolean;
}

const WORD_SYNONYMS: Record<string, string[]> = {
  red: ['red', 'read'],
  blue: ['blue', 'blew'],
  green: ['green', 'grin'],
  yellow: ['yellow', 'gold', 'amber'],
  go: ['go', 'start', 'zoom', 'forward'],
  stop: ['stop', 'freeze', 'halt', 'wait'],
  spin: ['spin', 'twirl', 'turn', 'dance'],
  dance: ['dance', 'party', 'boogie', 'spin'],
  music: ['music', 'sing', 'song', 'melody', 'play'],
  bow: ['bow', 'bough', 'ta da', 'tada', 'finish', 'back'],
  light: ['light', 'lights', 'lamp', 'glow', 'shine', 'on'],
  open: ['open', 'unlock', 'magic'],
  sesame: ['sesame', 'treasure', 'secret', 'gold'],
  wake: ['wake', 'awake', 'hello', 'hi', 'hey'],
  sleep: ['sleep', 'goodnight', 'night', 'nap'],
  mbot: ['mbot', 'm bot', 'embot', 'em bot', 'inbot', 'ambot', 'am bot', 'robot'],
};

function normalizePhrase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks whether a spoken transcript contains a target trigger word
 * (supports kid-friendly UK speech homophones and multi-word triggers).
 */
export function matchSpokenWord(rawTranscript: string, targetWord: string): boolean {
  const heard = normalizePhrase(rawTranscript);
  const target = normalizePhrase(targetWord);
  if (!heard || !target) return false;

  const variants = new Set<string>([target]);
  if (WORD_SYNONYMS[target]) {
    for (const v of WORD_SYNONYMS[target]) variants.add(v);
  }

  for (const variant of variants) {
    if (variant.includes(' ')) {
      if (heard.includes(variant)) return true;
    } else {
      const re = new RegExp(`\\b${variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(heard)) return true;
    }
  }
  return false;
}

/**
 * Matches spoken Chromebook microphone transcripts against mBot's configured name
 * (plus common SpeechRecognition phonetic spellings of "mBot") and optional pet commands.
 */
export function matchVoiceNameCommand(
  rawTranscript: string,
  botName: string,
  requireName = true
): VoiceCommandMatch | null {
  const text = normalizePhrase(rawTranscript);
  if (!text) return null;

  const cleanBot = normalizePhrase(botName);
  const aliases = new Set<string>(['robot']);
  if (cleanBot) aliases.add(cleanBot);
  if (!cleanBot || cleanBot === 'mbot' || cleanBot === 'm bot') {
    for (const a of WORD_SYNONYMS.mbot) aliases.add(a);
  }

  let matchedName = false;
  for (const alias of aliases) {
    if (alias && text.includes(alias)) {
      matchedName = true;
      break;
    }
  }

  if (requireName && !matchedName) return null;

  if (/\b(stop|freeze|halt|stay)\b/.test(text)) {
    return { action: 'stop', matchedName };
  }
  if (/\b(dance|spin|zoom|zoomies|twirl|party)\b/.test(text)) {
    return { action: 'dance', matchedName };
  }
  if (/\b(sing|song|music|play)\b/.test(text)) {
    return { action: 'sing', matchedName };
  }
  if (/\b(sleep|night|goodnight|bed|nap|lullaby)\b/.test(text)) {
    return { action: 'sleep', matchedName };
  }
  if (/\b(come|here|forward|fetch|go)\b/.test(text)) {
    return { action: 'come', matchedName };
  }
  if (/\b(red|fire)\b/.test(text)) {
    return { action: 'colorRed', matchedName };
  }
  if (/\b(blue|blew|cyan|sky)\b/.test(text)) {
    return { action: 'colorBlue', matchedName };
  }
  if (/\b(green|emerald|mint)\b/.test(text)) {
    return { action: 'colorGreen', matchedName };
  }
  if (/\b(rainbow|disco|flash|sparkle)\b/.test(text)) {
    return { action: 'rainbow', matchedName };
  }
  if (/\b(bark|woof|puppy|dog)\b/.test(text)) {
    return { action: 'bark', matchedName };
  }
  if (/\b(siren|police|rescue|alarm)\b/.test(text)) {
    return { action: 'siren', matchedName };
  }
  if (matchedName) {
    return { action: 'greet', matchedName: true };
  }
  return null;
}

export const DEFAULT_VOICE_WORDS = [
  'go',
  'stop',
  'spin',
  'red',
  'yellow',
  'green',
  'music',
  'light',
  'open',
  'sesame',
  'bow',
  'hello',
];
