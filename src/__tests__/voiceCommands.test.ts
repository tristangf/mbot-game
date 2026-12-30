import { describe, expect, it } from 'vitest';
import { matchSpokenWord, matchVoiceNameCommand } from '../lib/voiceCommands';

describe('matchVoiceNameCommand & matchSpokenWord', () => {
  it('recognizes mBot and common UK phonetic spellings', () => {
    expect(matchVoiceNameCommand('Hey mBot!', 'mBot')?.action).toBe('greet');
    expect(matchVoiceNameCommand('embot', 'mBot')?.action).toBe('greet');
    expect(matchVoiceNameCommand('m bot dance please', 'mBot')?.action).toBe('dance');
    expect(matchVoiceNameCommand('robot come here', 'mBot')?.action).toBe('come');
  });

  it('recognizes custom pet names and direct command words', () => {
    expect(matchVoiceNameCommand('Sparky sing a song', 'Sparky')?.action).toBe('sing');
    expect(matchVoiceNameCommand('goodnight Sparky', 'Sparky')?.action).toBe('sleep');
    expect(matchVoiceNameCommand('Sparky stop', 'Sparky')?.action).toBe('stop');
    expect(matchVoiceNameCommand('hello there', 'Sparky')).toBeNull();
    // Direct word mode (requireName = false)
    expect(matchVoiceNameCommand('turn red please', 'mBot', false)?.action).toBe('colorRed');
    expect(matchVoiceNameCommand('rainbow disco', 'mBot', false)?.action).toBe('rainbow');
    expect(matchVoiceNameCommand('woof bark', 'mBot', false)?.action).toBe('bark');
  });

  it('matches spoken trigger words including kid-friendly homophones', () => {
    expect(matchSpokenWord('ready steady go', 'go')).toBe(true);
    expect(matchSpokenWord('I read the light', 'red')).toBe(true);
    expect(matchSpokenWord('open sesame now', 'sesame')).toBe(true);
    expect(matchSpokenWord('banana', 'green')).toBe(false);
  });
});
