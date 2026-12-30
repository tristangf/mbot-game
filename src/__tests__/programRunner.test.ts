import { describe, expect, it } from 'vitest';
import {
  computeGhostPath,
  computeMissionStars,
  computeVirtualSensors,
  executeBlockProgram,
} from '../lib/programRunner';
import { MbotHardwareDriver } from '../lib/mbotHardware';
import { MISSIONS } from '../data/curriculum';
import type { BlockItem, LiveBotState, MbotCalibration } from '../types';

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

describe('Virtual Sensors & Ghost Path', () => {
  it('detects toy friend inside the ultrasonic cone and ignores toys behind', () => {
    const ahead = computeVirtualSensors(100, 160, 0, [{ id: 'chicky', x: 160, y: 160 }], 'none', false);
    const behind = computeVirtualSensors(100, 160, 180, [{ id: 'chicky', x: 160, y: 160 }], 'none', false);
    expect(ahead.ultrasonicCm).toBeLessThan(20);
    expect(behind.ultrasonicCm).toBeGreaterThan(25);
  });

  it('detects black tape lineEdge, dark vs bright light levels, and loud vs quiet sound levels', () => {
    const onTape = computeVirtualSensors(286, 160, 0, [], 'lineEdge', true, true);
    const offTape = computeVirtualSensors(100, 160, 0, [], 'lineEdge', false, false);
    expect(onTape.lineValue).toBe(0);
    expect(onTape.lightLevel).toBeLessThan(300);
    expect(onTape.soundLevel).toBeGreaterThanOrEqual(360);
    expect(offTape.lineValue).toBe(3);
    expect(offTape.lightLevel).toBeGreaterThan(700);
    expect(offTape.soundLevel).toBeLessThan(360);
  });

  it('computes a closed square ghost path for a Repeat 4 loop', () => {
    const squareBlocks: BlockItem[] = [
      {
        id: 'rep',
        kind: 'repeat',
        repeatCount: 4,
        children: [
          { id: 'm', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1 },
          { id: 't', kind: 'turn', turnDir: 'right', speed: 'normal', seconds: 1 },
        ],
      },
    ];
    const pts = computeGhostPath(squareBlocks, 140, 110, 0);
    expect(pts).toHaveLength(5);
    const end = pts[pts.length - 1];
    expect(Math.hypot(end.x - 140, end.y - 110)).toBeLessThan(2);
  });
});

describe('Block Program Runner & 3-Star Mastery', () => {
  it('collects rug stars, tracks LEDs/notes, and awards 3 stars', async () => {
    const origSetTimeout = globalThis.setTimeout;
    const fastWindow = {
      setTimeout: (fn: () => void) => origSetTimeout(fn, 0),
      clearTimeout: (id: number) => globalThis.clearTimeout(id),
    };
    Object.defineProperty(globalThis, 'window', { value: fastWindow, configurable: true });

    try {
      const hw = new MbotHardwareDriver(TEST_CAL);
      let state = makeBotState(100, 160, 0);
      const collected: string[] = [];
      const blocks: BlockItem[] = [
        { id: 'l1', kind: 'led', ledSide: 'left', colorHex: '#f46b87' },
        { id: 'n1', kind: 'note', noteName: 'C4', beats: 0.25 },
        { id: 'm1', kind: 'move', moveDir: 'forward', speed: 'normal', seconds: 1.5 },
      ];

      const summary = await executeBlockProgram({
        blocks,
        runOnHardware: false,
        hardware: hw,
        simAudio: false,
        collectibles: [{ id: 'star-1', x: 155, y: 160, icon: '⭐', label: 'Star 1' }],
        onCollect: (id) => collected.push(id),
        getState: () => state,
        updateState: (u) => {
          state = u(state);
        },
        getArenaEnv: () => ({ toyProps: [], trackMode: 'none', roomDark: false }),
        onHighlightBlock: () => {},
        abortSignal: new AbortController().signal,
      });

      expect(collected).toEqual(['star-1']);
      expect(summary.collectiblesFound).toBe(1);
      expect(summary.leftRightSplitUsed).toBe(true);
      expect(summary.notesPlayed).toBe(1);
      expect(summary.distanceTravelledCm).toBeGreaterThan(30);

      const mastery = computeMissionStars(MISSIONS[0], summary);
      expect(mastery.stars).toBe(3);
    } finally {
      Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
    }
  });

  it('brakes automatically on driveUntil when approaching a plushie', async () => {
    const origSetTimeout = globalThis.setTimeout;
    const fastWindow = {
      setTimeout: (fn: () => void) => origSetTimeout(fn, 0),
      clearTimeout: (id: number) => globalThis.clearTimeout(id),
    };
    Object.defineProperty(globalThis, 'window', { value: fastWindow, configurable: true });

    try {
      const hw = new MbotHardwareDriver(TEST_CAL);
      let state = makeBotState(100, 160, 0);
      const summary = await executeBlockProgram({
        blocks: [
          {
            id: 'du',
            kind: 'driveUntil',
            condition: 'obstacleNear',
            distanceThresholdCm: 20,
            speed: 'normal',
          },
        ],
        runOnHardware: false,
        hardware: hw,
        simAudio: false,
        getState: () => state,
        updateState: (u) => {
          state = u(state);
        },
        getArenaEnv: () => ({
          toyProps: [{ id: 'lamby', x: 240, y: 160 }],
          trackMode: 'none',
          roomDark: false,
        }),
        onHighlightBlock: () => {},
        abortSignal: new AbortController().signal,
      });

      expect(summary.stoppedNearToy).toBe(true);
      expect(state.x).toBeLessThan(220);
    } finally {
      Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
    }
  });

  it('runs loudSound branch when roomLoud is true and quietRoom branch when false', async () => {
    const origSetTimeout = globalThis.setTimeout;
    const fastWindow = {
      setTimeout: (fn: () => void) => origSetTimeout(fn, 0),
      clearTimeout: (id: number) => globalThis.clearTimeout(id),
    };
    Object.defineProperty(globalThis, 'window', { value: fastWindow, configurable: true });

    try {
      const hw = new MbotHardwareDriver(TEST_CAL);
      let state = makeBotState(120, 160, 0);
      const blocks: BlockItem[] = [
        {
          id: 'if-loud',
          kind: 'ifSensor',
          condition: 'loudSound',
          children: [{ id: 'l-red', kind: 'led', ledSide: 'both', colorHex: '#ef4444' }],
        },
        {
          id: 'if-quiet',
          kind: 'ifSensor',
          condition: 'quietRoom',
          children: [{ id: 'l-green', kind: 'led', ledSide: 'both', colorHex: '#22c55e' }],
        },
      ];

      const loudSummary = await executeBlockProgram({
        blocks,
        runOnHardware: false,
        hardware: hw,
        simAudio: false,
        getState: () => state,
        updateState: (u) => {
          state = u(state);
        },
        getArenaEnv: () => ({ toyProps: [], trackMode: 'none', roomDark: false, roomLoud: true }),
        onHighlightBlock: () => {},
        abortSignal: new AbortController().signal,
      });
      expect(loudSummary.ledColorsUsed.has('#ef4444')).toBe(true);
      expect(loudSummary.ledColorsUsed.has('#22c55e')).toBe(false);

      const quietSummary = await executeBlockProgram({
        blocks,
        runOnHardware: false,
        hardware: hw,
        simAudio: false,
        getState: () => state,
        updateState: (u) => {
          state = u(state);
        },
        getArenaEnv: () => ({ toyProps: [], trackMode: 'none', roomDark: false, roomLoud: false }),
        onHighlightBlock: () => {},
        abortSignal: new AbortController().signal,
      });
      expect(quietSummary.ledColorsUsed.has('#ef4444')).toBe(false);
      expect(quietSummary.ledColorsUsed.has('#22c55e')).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
    }
  });

  it('waits on startTrigger and waitUntil until the sensor condition becomes true', async () => {
    const origSetTimeout = globalThis.setTimeout;
    const fastWindow = {
      setTimeout: (fn: () => void) => origSetTimeout(fn, 0),
      clearTimeout: (id: number) => globalThis.clearTimeout(id),
    };
    Object.defineProperty(globalThis, 'window', { value: fastWindow, configurable: true });

    try {
      const hw = new MbotHardwareDriver(TEST_CAL);
      let state = makeBotState(120, 160, 0);
      let polls = 0;
      const waited: Array<string | null> = [];

      const summary = await executeBlockProgram({
        blocks: [
          { id: 'w1', kind: 'waitUntil', condition: 'brightRoom' },
          { id: 'l1', kind: 'led', ledSide: 'both', colorHex: '#facc15' },
        ],
        startTrigger: 'loudSound',
        runOnHardware: false,
        hardware: hw,
        simAudio: false,
        getState: () => state,
        updateState: (u) => {
          state = u(state);
        },
        getArenaEnv: () => {
          polls += 1;
          return {
            toyProps: [],
            trackMode: 'none',
            roomDark: polls < 4, // becomes bright on 4th poll
            roomLoud: polls >= 2, // clap happens on 2nd poll
          };
        },
        onHighlightBlock: () => {},
        onWaitingForSensor: (c) => waited.push(c),
        abortSignal: new AbortController().signal,
      });

      expect(summary.usedSensorCondition.has('loudSound')).toBe(true);
      expect(summary.usedSensorCondition.has('brightRoom')).toBe(true);
      expect(summary.ledColorsUsed.has('#facc15')).toBe(true);
      expect(waited).toContain('loudSound');
      expect(waited).toContain('brightRoom');
      expect(waited[waited.length - 1]).toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
    }
  });

  it('respects custom soundThreshold & lightThreshold and executes spoken word triggers', async () => {
    const origSetTimeout = globalThis.setTimeout;
    const fastWindow = {
      setTimeout: (fn: () => void) => origSetTimeout(fn, 0),
      clearTimeout: (id: number) => globalThis.clearTimeout(id),
    };
    Object.defineProperty(globalThis, 'window', { value: fastWindow, configurable: true });

    try {
      const hw = new MbotHardwareDriver(TEST_CAL);
      // Quiet sound level is 75 in virtual mode; lowering soundThreshold to 60 should trigger loudSound!
      let state = makeBotState(120, 160, 0);
      const heardWords: string[] = [];

      const summary = await executeBlockProgram({
        blocks: [
          {
            id: 'if-soft-clap',
            kind: 'ifSensor',
            condition: 'loudSound',
            children: [{ id: 'l-gold', kind: 'led', ledSide: 'both', colorHex: '#facc15' }],
          },
          { id: 'w-spin', kind: 'waitWord', triggerWord: 'spin' },
          { id: 'l-pink', kind: 'led', ledSide: 'both', colorHex: '#f46b87' },
        ],
        startTrigger: 'spokenWord',
        startWord: 'go',
        thresholds: { soundThreshold: 60, lightThreshold: 500, ultrasonicThresholdCm: 25 },
        runOnHardware: false,
        hardware: hw,
        simAudio: false,
        getState: () => state,
        updateState: (u) => {
          state = u(state);
        },
        getArenaEnv: () => ({
          toyProps: [],
          trackMode: 'none',
          roomDark: false,
          roomLoud: false, // virtual soundLevel = 75, which is >= custom threshold 60!
        }),
        onHighlightBlock: () => {},
        waitForSpokenWord: async (word) => {
          heardWords.push(word);
        },
        abortSignal: new AbortController().signal,
      });

      expect(heardWords).toEqual(['go', 'spin']);
      expect(summary.wordsTriggered.has('go')).toBe(true);
      expect(summary.wordsTriggered.has('spin')).toBe(true);
      expect(summary.ledColorsUsed.has('#facc15')).toBe(true);
      expect(summary.ledColorsUsed.has('#f46b87')).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });
    }
  });
});
