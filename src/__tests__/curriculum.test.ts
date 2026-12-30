import { describe, expect, it } from 'vitest';
import {
  BOT_HATS,
  BUG_BUSTER_MISSIONS,
  CHASSIS_SKINS,
  cloneBlocks,
  FLOOR_GAMES,
  getMissionCollectibles,
  getMissionEducation,
  MISSIONS,
  STICKER_BADGES,
  TOY_FRIENDS,
  WORLDS,
} from '../data/curriculum';
import { executeBlockProgram } from '../lib/programRunner';
import { MbotHardwareDriver } from '../lib/mbotHardware';
import type { LiveBotState, MbotCalibration } from '../types';

const TEST_CAL: MbotCalibration = {
  botName: 'mBot',
  commanderName: 'Ilse',
  chassisColor: 'blue',
  botHat: '',
  swapMotors: false,
  invertLeft: false,
  invertRight: false,
  ultrasonicPort: 3,
  linePort: 2,
  lightPort: 6,
  simAudio: false,
  voiceEnabled: false,
};

function makeBotState(x = 120, y = 160, angleDeg = 0): LiveBotState {
  return {
    leftSpeed: 0,
    rightSpeed: 0,
    leftLed: { r: 0, g: 0, b: 0 },
    rightLed: { r: 0, g: 0, b: 0 },
    buzzerHz: 0,
    ultrasonicCm: 80,
    lineValue: 3,
    lightLevel: 820,
    soundLevel: 75,
    buttonPressed: false,
    x,
    y,
    angleDeg,
    trail: [],
  };
}

describe('Curriculum & Rewards Integrity', () => {
  it('has 8 worlds and 40 unique missions with valid hosts, KS2 facts, and multi-step checklists', () => {
    expect(WORLDS).toHaveLength(8);
    expect(MISSIONS).toHaveLength(40);
    const ids = new Set(MISSIONS.map((m) => m.id));
    expect(ids.size).toBe(40);

    for (const m of MISSIONS) {
      expect(TOY_FRIENDS[m.host]).toBeDefined();
      expect(m.title.length).toBeGreaterThan(3);
      expect(m.goalText.length).toBeGreaterThan(5);
      expect(m.starsReward).toBeGreaterThan(0);
      expect(Array.isArray(m.starterBlocks)).toBe(true);
      expect(typeof m.evaluate).toBe('function');

      const edu = getMissionEducation(m);
      expect(edu.conceptLabel.length).toBeGreaterThan(5);
      expect(edu.learnFact.length).toBeGreaterThan(10);
      expect(edu.steps.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('has 15 hats up to 600 stars and 5 chassis skins in ascending star order', () => {
    expect(BOT_HATS).toHaveLength(15);
    expect(BOT_HATS[BOT_HATS.length - 1].starsNeeded).toBe(600);
    for (let i = 1; i < BOT_HATS.length; i++) {
      expect(BOT_HATS[i].starsNeeded).toBeGreaterThanOrEqual(BOT_HATS[i - 1].starsNeeded);
    }

    expect(CHASSIS_SKINS).toHaveLength(5);
    for (let i = 1; i < CHASSIS_SKINS.length; i++) {
      expect(CHASSIS_SKINS[i].starsNeeded).toBeGreaterThan(CHASSIS_SKINS[i - 1].starsNeeded);
    }
  });

  it('has 8 floor games with starter blocks and 14 unique stickers', () => {
    expect(FLOOR_GAMES).toHaveLength(8);
    for (const fg of FLOOR_GAMES) {
      expect(TOY_FRIENDS[fg.host]).toBeDefined();
      expect(fg.starterBlocks && fg.starterBlocks.length).toBeGreaterThan(0);
    }

    expect(STICKER_BADGES.length).toBeGreaterThanOrEqual(14);
    expect(new Set(STICKER_BADGES.map((s) => s.id)).size).toBe(STICKER_BADGES.length);
  });

  it('provides rug collectibles for Free Lab and driving/sensor worlds', () => {
    expect(getMissionCollectibles(null).length).toBeGreaterThan(0);
    const w3 = MISSIONS.find((m) => m.worldId === 3)!;
    const w4 = MISSIONS.find((m) => m.worldId === 4)!;
    expect(getMissionCollectibles(w3).length).toBeGreaterThan(0);
    expect(getMissionCollectibles(w4).length).toBeGreaterThan(0);
  });

  it('cloneBlocks produces deep copies with fresh unique IDs', () => {
    const src = BUG_BUSTER_MISSIONS[0].starterBlocks;
    const copy = cloneBlocks(src);
    expect(copy).toHaveLength(src.length);
    expect(copy[0].id).not.toBe(src[0].id);
    expect(copy[0].children?.[0].id).not.toBe(src[0].children?.[0].id);
  });

  it('all 3 Bug Buster starter programs fail before fixing', async () => {
    const hw = new MbotHardwareDriver(TEST_CAL);
    // Stub fast timers so execution finishes instantly
    const origSetTimeout = globalThis.setTimeout;
    const fastWindow = {
      setTimeout: (fn: () => void) => origSetTimeout(fn, 0),
      clearTimeout: (id: number) => globalThis.clearTimeout(id),
    };
    Object.defineProperty(globalThis, 'window', { value: fastWindow, configurable: true });

    try {
      for (const bm of BUG_BUSTER_MISSIONS) {
        let state = makeBotState(
          bm.arenaSetup.startX ?? 120,
          bm.arenaSetup.startY ?? 160,
          bm.arenaSetup.startAngleDeg ?? 0
        );
        const controller = new AbortController();
        const summary = await executeBlockProgram({
          blocks: cloneBlocks(bm.starterBlocks),
          runOnHardware: false,
          hardware: hw,
          simAudio: false,
          getState: () => state,
          updateState: (u) => {
            state = u(state);
          },
          getArenaEnv: () => ({
            toyProps: bm.arenaSetup.toyProps,
            trackMode: bm.arenaSetup.showBlackTrack || 'none',
            roomDark: Boolean(bm.arenaSetup.roomDark),
          }),
          onHighlightBlock: () => {},
          abortSignal: controller.signal,
        });
        expect(bm.evaluate(summary).passed, `${bm.id} starter should fail!`).toBe(false);
      }
    } finally {
      Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
    }
  });
});
