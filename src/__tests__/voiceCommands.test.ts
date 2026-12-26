import { describe, expect, it } from 'vitest';
import { matchVoiceNameCommand } from '../lib/voiceCommands';

describe('matchVoiceNameCommand', () => {
  it('recognizes mBot and common UK phonetic spellings', () => {
    expect(matchVoiceNameCommand('Hey mBot!', 'mBot')?.action).toBe('greet');
    expect(matchVoiceNameCommand('embot', 'mBot')?.action).toBe('greet');
    expect(matchVoiceNameCommand('m bot dance please', 'mBot')?.action).toBe('dance');
    expect(matchVoiceNameCommand('robot come here', 'mBot')?.action).toBe('come');
  });

  it('recognizes custom pet names and specific voice commands', () => {
    expect(matchVoiceNameCommand('Sparky sing a song', 'Sparky')?.action).toBe('sing');
    expect(matchVoiceNameCommand('goodnight Sparky', 'Sparky')?.action).toBe('sleep');
    expect(matchVoiceNameCommand('Sparky stop', 'Sparky')?.action).toBe('stop');
    expect(matchVoiceNameCommand('hello there', 'Sparky')).toBeNull();
  });
});
