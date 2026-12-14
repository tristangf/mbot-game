import { describe, expect, it, vi } from 'vitest';
import {
  listEnglishVoices,
  pickBestVoice,
  setPreferredVoiceName,
  speakUkAloud,
} from '../lib/soundAndSpeech';

function fakeVoice(name: string, lang: string, localService = true): SpeechSynthesisVoice {
  return {
    name,
    lang,
    localService,
    default: false,
    voiceURI: name,
  } as SpeechSynthesisVoice;
}

describe('Sound & Speech (UK Natural Voice + Ilse Pronunciation)', () => {
  it('ranks Neural/Natural UK voices above Google UK above eSpeak and supports manual override', () => {
    const mockVoices = [
      fakeVoice('eSpeak English (Great Britain)', 'en-GB', true),
      fakeVoice('Google US English', 'en-US', false),
      fakeVoice('Google UK English Female', 'en-GB', false),
      fakeVoice('Microsoft Libby Online (Natural) - English (United Kingdom)', 'en-GB', false),
    ];

    const speakSpy = vi.fn();
    const cancelSpy = vi.fn();
    class FakeUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }

    Object.defineProperty(globalThis, 'window', {
      value: {
        speechSynthesis: {
          getVoices: () => mockVoices,
          speak: speakSpy,
          cancel: cancelSpy,
          addEventListener: () => {},
        },
      },
      configurable: true,
    });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: FakeUtterance,
      configurable: true,
    });

    try {
      setPreferredVoiceName('');
      const ranked = listEnglishVoices();
      expect(ranked[0].name).toContain('Libby');
      expect(ranked[1].name).toContain('Google UK English Female');
      expect(ranked[ranked.length - 1].name).toContain('eSpeak');

      // Manual preference override works
      setPreferredVoiceName('Google UK English Female');
      expect(pickBestVoice()?.name).toBe('Google UK English Female');

      // Phonetic pronunciation of Ilse / Ilse's + emoji stripping
      speakUkAloud("Hooray Ilse! 🤖✨ Ilse's mBot won!", true);
      expect(cancelSpy).toHaveBeenCalled();
      expect(speakSpy).toHaveBeenCalledTimes(1);
      const utter = speakSpy.mock.calls[0][0] as FakeUtterance;
      expect(utter.text).toBe("Hooray Ill-see! Ill-see's mBot won!");
      expect(utter.pitch).toBe(1.0);
    } finally {
      setPreferredVoiceName('');
      Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
    }
  });
});
