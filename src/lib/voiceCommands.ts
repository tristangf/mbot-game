export type VoicePetAction = 'greet' | 'dance' | 'sing' | 'sleep' | 'come' | 'stop';

export interface VoiceCommandMatch {
  action: VoicePetAction;
  matchedName: boolean;
}

/**
 * Matches spoken Chromebook microphone transcripts against mBot's configured name
 * (plus common SpeechRecognition phonetic spellings of "mBot") and optional pet commands.
 */
export function matchVoiceNameCommand(
  rawTranscript: string,
  botName: string
): VoiceCommandMatch | null {
  const text = rawTranscript.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return null;

  const cleanBot = botName.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const aliases = new Set<string>(['robot']);
  if (cleanBot) aliases.add(cleanBot);
  if (!cleanBot || cleanBot === 'mbot' || cleanBot === 'm bot') {
    aliases.add('mbot');
    aliases.add('m bot');
    aliases.add('embot');
    aliases.add('em bot');
    aliases.add('inbot');
    aliases.add('am bot');
    aliases.add('ambot');
  }

  let matchedName = false;
  for (const alias of aliases) {
    if (alias && text.includes(alias)) {
      matchedName = true;
      break;
    }
  }

  if (!matchedName) return null;

  if (/\b(stop|freeze|halt|stay)\b/.test(text)) {
    return { action: 'stop', matchedName: true };
  }
  if (/\b(dance|spin|zoom|zoomies|twirl|party)\b/.test(text)) {
    return { action: 'dance', matchedName: true };
  }
  if (/\b(sing|song|music|play)\b/.test(text)) {
    return { action: 'sing', matchedName: true };
  }
  if (/\b(sleep|night|goodnight|bed|nap|lullaby)\b/.test(text)) {
    return { action: 'sleep', matchedName: true };
  }
  if (/\b(come|here|forward|fetch)\b/.test(text)) {
    return { action: 'come', matchedName: true };
  }
  return { action: 'greet', matchedName: true };
}
