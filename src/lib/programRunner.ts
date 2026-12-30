import type {
  ArenaCollectible,
  ArenaToyProp,
  BlockItem,
  LiveBotState,
  Mission,
  MissionCheckSummary,
  RgbColor,
  SensorCondition,
  SensorThresholds,
  SfxKind,
  SongKind,
  SpeedPreset,
  StartTrigger,
} from '../types';
import type { MbotHardwareDriver } from './mbotHardware';
import { JUKEBOX_SONGS, NOTE_FREQUENCIES, playSimTone, SFX_SEQUENCES } from './soundAndSpeech';

export const LED_PALETTE: Array<{ name: string; hex: string; rgb: RgbColor }> = [
  { name: 'Rose Pink', hex: '#f46b87', rgb: { r: 244, g: 107, b: 135 } },
  { name: 'Royal Purple', hex: '#7c68d8', rgb: { r: 124, g: 104, b: 216 } },
  { name: 'Sunny Gold', hex: '#facc15', rgb: { r: 255, g: 200, b: 20 } },
  { name: 'Mint Green', hex: '#2dd4bf', rgb: { r: 45, g: 212, b: 191 } },
  { name: 'Sky Cyan', hex: '#38bdf8', rgb: { r: 56, g: 189, b: 248 } },
  { name: 'Fire Red', hex: '#ef4444', rgb: { r: 245, g: 35, b: 35 } },
  { name: 'Emerald', hex: '#22c55e', rgb: { r: 34, g: 215, b: 85 } },
  { name: 'Snow White', hex: '#f8fafc', rgb: { r: 235, g: 235, b: 255 } },
];

export function hexToRgb(hex?: string): RgbColor {
  const found = LED_PALETTE.find((c) => c.hex.toLowerCase() === (hex || '').toLowerCase());
  if (found) return found.rgb;
  const clean = (hex || '#f46b87').replace('#', '');
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return { r: 244, g: 107, b: 135 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function speedToPwm(preset: SpeedPreset = 'normal'): number {
  if (preset === 'gentle') return 110;
  if (preset === 'turbo') return 215;
  return 155;
}

// 2.2 arena pixels = 1 cm (so 400px arena is ~180 cm wide carpet mat)
const PX_PER_CM = 2.2;

export function computeVirtualSensors(
  x: number,
  y: number,
  angleDeg: number,
  toyProps: ArenaToyProp[],
  trackMode: 'none' | 'lineEdge' | 'ovalTrack',
  roomDark: boolean,
  roomLoud = false
): { ultrasonicCm: number; lineValue: number; lightLevel: number; soundLevel: number } {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);

  // Raycast forward from nose (18px ahead of center) up to 260px (~118 cm)
  let minDistPx = 280;
  const noseX = x + dx * 16;
  const noseY = y + dy * 16;

  // Check distance to arena walls along heading ray
  for (let step = 4; step <= 280; step += 4) {
    const rx = noseX + dx * step;
    const ry = noseY + dy * step;
    if (rx <= 12 || rx >= 388 || ry <= 12 || ry >= 308) {
      minDistPx = Math.min(minDistPx, step);
      break;
    }
  }

  // Check distance to toy friends within a +/- 24 degree ultrasonic cone
  for (const prop of toyProps) {
    const vx = prop.x - noseX;
    const vy = prop.y - noseY;
    const dist = Math.hypot(vx, vy);
    if (dist < 1) {
      minDistPx = 4;
      continue;
    }
    const dot = (vx * dx + vy * dy) / dist;
    if (dot > 0.86) {
      // Within ultrasonic cone; subtract toy plush radius (~18px)
      const surfaceDist = Math.max(4, dist - 20);
      minDistPx = Math.min(minDistPx, surfaceDist);
    }
  }

  const ultrasonicCm = Math.max(3, Math.round((minDistPx / PX_PER_CM) * 10) / 10);

  // Virtual Line Follower (left/right IR eyes slightly ahead of center)
  const perpX = -dy;
  const perpY = dx;
  const leftEyeX = x + dx * 14 - perpX * 6;
  const leftEyeY = y + dy * 14 - perpY * 6;
  const rightEyeX = x + dx * 14 + perpX * 6;
  const rightEyeY = y + dy * 14 + perpY * 6;

  const isOnBlack = (px: number, py: number): boolean => {
    if (trackMode === 'lineEdge') {
      // Vertical black tape strip across x = 292..308
      return px >= 288 && px <= 312;
    }
    if (trackMode === 'ovalTrack') {
      // Rounded track ring around center (200, 160), radii (125, 92)
      const norm = Math.hypot((px - 200) / 125, (py - 160) / 92);
      return norm >= 0.88 && norm <= 1.12;
    }
    return false;
  };

  const leftBlack = isOnBlack(leftEyeX, leftEyeY);
  const rightBlack = isOnBlack(rightEyeX, rightEyeY);
  // Makeblock MeLineFollower: 0 = both black, 1 = left black/right white, 2 = left white/right black, 3 = both white
  const lineValue = (leftBlack ? 0 : 2) + (rightBlack ? 0 : 1);
  const lightLevel = roomDark ? 140 : 820;
  const soundLevel = roomLoud ? 740 : 75;

  return { ultrasonicCm, lineValue, lightLevel, soundLevel };
}

function flattenBlocks(blocks: BlockItem[]): BlockItem[] {
  const out: BlockItem[] = [];
  for (const b of blocks) {
    out.push(b);
    if (b.children?.length) {
      out.push(...flattenBlocks(b.children));
    }
  }
  return out;
}

export const DEFAULT_SENSOR_THRESHOLDS: SensorThresholds = {
  soundThreshold: 220,
  lightThreshold: 380,
  ultrasonicThresholdCm: 20,
};

export interface RunProgramOptions {
  blocks: BlockItem[];
  startTrigger?: StartTrigger;
  startWord?: string;
  thresholds?: Partial<SensorThresholds>;
  runOnHardware: boolean;
  hardware: MbotHardwareDriver;
  simAudio: boolean;
  slowMo?: boolean;
  turn90Seconds?: number;
  collectibles?: ArenaCollectible[];
  onCollect?: (collectibleId: string) => void;
  getState: () => LiveBotState;
  updateState: (updater: (prev: LiveBotState) => LiveBotState) => void;
  getArenaEnv: () => {
    toyProps: ArenaToyProp[];
    trackMode: 'none' | 'lineEdge' | 'ovalTrack';
    roomDark: boolean;
    roomLoud?: boolean;
  };
  onHighlightBlock: (blockId: string | null) => void;
  onWaitingForSensor?: (cond: SensorCondition | null) => void;
  onWaitingForWord?: (word: string | null) => void;
  waitForSpokenWord?: (word: string, abortSignal: AbortSignal) => Promise<void>;
  abortSignal: AbortSignal;
}

export function computeGhostPath(
  blocks: BlockItem[],
  startX: number,
  startY: number,
  startAngleDeg: number
): Array<{ x: number; y: number }> {
  let x = startX;
  let y = startY;
  let angle = startAngleDeg;
  const pts: Array<{ x: number; y: number }> = [{ x, y }];

  const walk = (items: BlockItem[], depth: number) => {
    if (depth > 4 || pts.length > 90) return;
    for (const b of items) {
      if (pts.length > 90) break;
      if (b.kind === 'move') {
        const pwm = speedToPwm(b.speed || 'normal');
        const dir = b.moveDir === 'backward' ? -1 : 1;
        const distCm = dir * (pwm / 155) * 26 * (b.seconds ?? 1);
        const rad = (angle * Math.PI) / 180;
        x = Math.max(20, Math.min(380, x + Math.cos(rad) * distCm * PX_PER_CM));
        y = Math.max(20, Math.min(300, y + Math.sin(rad) * distCm * PX_PER_CM));
        pts.push({ x, y });
      } else if (b.kind === 'turn') {
        const pwm = speedToPwm(b.speed || 'normal');
        const dir = b.turnDir || 'right';
        const dur = b.seconds ?? (dir === 'spin' ? 2 : 1);
        const vCm = (pwm / 155) * 26;
        const delta = ((vCm * 2) / 52) * 90 * dur;
        angle += dir === 'left' ? -delta : delta;
      } else if (b.kind === 'driveUntil') {
        const pwm = speedToPwm(b.speed || 'normal');
        const distCm = (pwm / 155) * 26 * 1.4;
        const rad = (angle * Math.PI) / 180;
        x = Math.max(20, Math.min(380, x + Math.cos(rad) * distCm * PX_PER_CM));
        y = Math.max(20, Math.min(300, y + Math.sin(rad) * distCm * PX_PER_CM));
        pts.push({ x, y });
      } else if (b.kind === 'repeat' && b.children?.length) {
        const count = Math.max(1, Math.min(12, b.repeatCount ?? 4));
        for (let i = 0; i < count; i++) walk(b.children, depth + 1);
      } else if (b.kind === 'ifSensor' && b.children?.length) {
        walk(b.children, depth + 1);
      }
    }
  };

  walk(blocks, 0);
  return pts;
}

export function computeMissionStars(
  mission: Mission,
  summary: MissionCheckSummary
): { stars: 1 | 2 | 3; reasons: string[] } {
  let stars: 1 | 2 | 3 = 1;
  const reasons: string[] = ['⭐ Mission goal completed!'];

  const hasCleanStructure =
    summary.maxRepeatCount >= 2 ||
    (summary.totalCollectibles > 0 && summary.collectiblesFound >= summary.totalCollectibles) ||
    summary.allFlattenedBlocks.length <= 8;

  if (hasCleanStructure) {
    stars = 2;
    if (summary.totalCollectibles > 0 && summary.collectiblesFound >= summary.totalCollectibles) {
      reasons.push('⭐⭐ Collected all rug stars!');
    } else if (summary.maxRepeatCount >= 2) {
      reasons.push('⭐⭐ Smart loop engineering!');
    } else {
      reasons.push('⭐⭐ Super neat & compact code!');
    }
  }

  const hasFlairOrRealBot =
    summary.ranOnRealBot ||
    (summary.ledColorsUsed.size >= 1 && (summary.notesPlayed >= 1 || summary.songsPlayed.size >= 1 || summary.sfxPlayed.size >= 1)) ||
    (mission.isBugBuster && summary.allFlattenedBlocks.length <= 7);

  if (stars === 2 && hasFlairOrRealBot) {
    stars = 3;
    reasons.push(
      summary.ranOnRealBot
        ? '⭐⭐⭐ Real mBot Commander Bonus!'
        : '⭐⭐⭐ Creative Lights & Sound Flair!'
    );
  }

  return { stars, reasons };
}

function sleepAbortable(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error('ABORTED'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new Error('ABORTED'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function checkCondition(
  cond: SensorCondition,
  thresholdCm: number,
  state: LiveBotState,
  thresholds: SensorThresholds
): boolean {
  switch (cond) {
    case 'obstacleNear':
      return state.ultrasonicCm <= thresholdCm;
    case 'pathClear':
      return state.ultrasonicCm > thresholdCm;
    case 'onBlackLine':
      return state.lineValue < 3;
    case 'darkRoom':
      return state.lightLevel < thresholds.lightThreshold;
    case 'brightRoom':
      return state.lightLevel >= thresholds.lightThreshold;
    case 'loudSound':
      return state.soundLevel >= thresholds.soundThreshold;
    case 'quietRoom':
      return state.soundLevel < thresholds.soundThreshold;
  }
}

export async function executeBlockProgram(opts: RunProgramOptions): Promise<MissionCheckSummary> {
  const {
    blocks,
    startTrigger = 'runClick',
    startWord = 'go',
    thresholds: rawThresholds,
    runOnHardware,
    hardware,
    simAudio,
    slowMo = false,
    turn90Seconds = 0.55,
    collectibles = [],
    onCollect,
    getState,
    updateState,
    getArenaEnv,
    onHighlightBlock,
    onWaitingForSensor,
    onWaitingForWord,
    waitForSpokenWord,
    abortSignal,
  } = opts;

  const thresholds: SensorThresholds = {
    soundThreshold: rawThresholds?.soundThreshold ?? DEFAULT_SENSOR_THRESHOLDS.soundThreshold,
    lightThreshold: rawThresholds?.lightThreshold ?? DEFAULT_SENSOR_THRESHOLDS.lightThreshold,
    ultrasonicThresholdCm:
      rawThresholds?.ultrasonicThresholdCm ?? DEFAULT_SENSOR_THRESHOLDS.ultrasonicThresholdCm,
  };

  const collectedIds = new Set<string>();
  const timeScale = slowMo && !(runOnHardware && hardware.getMode() !== 'disconnected') ? 1.85 : 1;

  const allFlat = flattenBlocks(blocks);
  const summary: MissionCheckSummary = {
    usedBlockKinds: allFlat.map((b) => b.kind),
    totalTopBlocks: blocks.length,
    allFlattenedBlocks: allFlat,
    ledColorsUsed: new Set<string>(),
    leftRightSplitUsed: false,
    notesPlayed: 0,
    notesSequence: [],
    songsPlayed: new Set<SongKind>(),
    sfxPlayed: new Set<SfxKind>(),
    maxRepeatCount: 0,
    usedNestedLoop: false,
    usedSensorCondition: new Set<SensorCondition>(),
    wordsTriggered: new Set<string>(),
    distanceTravelledCm: 0,
    totalTurnDegrees: 0,
    stoppedNearToy: false,
    stoppedOnBlackLine: false,
    collectiblesFound: 0,
    totalCollectibles: collectibles.length,
    ranOnRealBot: runOnHardware && hardware.getMode() !== 'disconnected',
  };

  const useRealHw = runOnHardware && hardware.getMode() !== 'disconnected';

  const stepPhysics = async (
    leftPwm: number,
    rightPwm: number,
    durationSec: number,
    stopCondition?: { cond: SensorCondition; thresholdCm: number },
    hardwareDurationSec?: number
  ) => {
    updateState((prev) => ({ ...prev, leftSpeed: leftPwm, rightSpeed: rightPwm }));
    if (useRealHw) {
      await hardware.setMotors(leftPwm, rightPwm);
    }

    const effectiveDurationSec =
      useRealHw && hardwareDurationSec !== undefined ? hardwareDurationSec : durationSec;
    const tickMs = 50;
    const totalTicks = Math.max(1, Math.round((effectiveDurationSec * 1000) / tickMs));
    const simStepScale = durationSec / Math.max(0.05, effectiveDurationSec);

    for (let t = 0; t < totalTicks; t++) {
      if (abortSignal.aborted) throw new Error('ABORTED');

      // Check sensor stop condition before moving further
      if (stopCondition) {
        const cur = getState();
        if (checkCondition(stopCondition.cond, stopCondition.thresholdCm, cur, thresholds)) {
          if (stopCondition.cond === 'obstacleNear') summary.stoppedNearToy = true;
          if (stopCondition.cond === 'onBlackLine') summary.stoppedOnBlackLine = true;
          break;
        }
      }

      await sleepAbortable(Math.round(tickMs * timeScale), abortSignal);

      const env = getArenaEnv();
      let newlyCollected: string | null = null;
      updateState((prev) => {
        const dt = (tickMs / 1000) * simStepScale;
        // Convert PWM (-255..255) to cm/sec (~28 cm/s at normal 155 PWM)
        const vLeftCm = (leftPwm / 155) * 26;
        const vRightCm = (rightPwm / 155) * 26;
        const linearCm = ((vLeftCm + vRightCm) / 2) * dt;
        // Turn rate: ~90 deg in 1.0s when turning at normal speed (+/-155)
        const omegaDeg = ((vLeftCm - vRightCm) / 52) * 90 * dt;

        summary.distanceTravelledCm += Math.abs(linearCm);
        summary.totalTurnDegrees += Math.abs(omegaDeg);

        const nextAngle = prev.angleDeg + omegaDeg;
        const rad = (nextAngle * Math.PI) / 180;
        const nextX = Math.max(20, Math.min(380, prev.x + Math.cos(rad) * linearCm * PX_PER_CM));
        const nextY = Math.max(20, Math.min(300, prev.y + Math.sin(rad) * linearCm * PX_PER_CM));

        for (const item of collectibles) {
          if (!collectedIds.has(item.id) && Math.hypot(nextX - item.x, nextY - item.y) <= 27) {
            collectedIds.add(item.id);
            summary.collectiblesFound = collectedIds.size;
            newlyCollected = item.id;
          }
        }

        const trailColor =
          prev.leftLed.r + prev.leftLed.g + prev.leftLed.b > 30
            ? `rgb(${prev.leftLed.r}, ${prev.leftLed.g}, ${prev.leftLed.b})`
            : '#7c68d8';

        const nextTrail =
          Math.abs(linearCm) > 0.05
            ? [...prev.trail.slice(-140), { x: nextX, y: nextY, color: trailColor }]
            : prev.trail;

        // Only overwrite sensors from virtual arena when NOT actively connected to physical hardware
        const virt = computeVirtualSensors(
          nextX,
          nextY,
          nextAngle,
          env.toyProps,
          env.trackMode,
          env.roomDark,
          Boolean(env.roomLoud)
        );

        return {
          ...prev,
          x: nextX,
          y: nextY,
          angleDeg: nextAngle,
          trail: nextTrail,
          ultrasonicCm: useRealHw ? prev.ultrasonicCm : virt.ultrasonicCm,
          lineValue: useRealHw ? prev.lineValue : virt.lineValue,
          lightLevel: useRealHw ? prev.lightLevel : virt.lightLevel,
          soundLevel: useRealHw ? prev.soundLevel : virt.soundLevel,
        };
      });
      if (newlyCollected) {
        playSimTone(880, 95, simAudio);
        window.setTimeout(() => playSimTone(1175, 120, simAudio), 95);
        onCollect?.(newlyCollected);
      }
    }

    updateState((prev) => ({ ...prev, leftSpeed: 0, rightSpeed: 0 }));
    if (useRealHw) {
      await hardware.setMotors(0, 0);
    }
  };

  const runList = async (items: BlockItem[], depth: number): Promise<void> => {
    for (const block of items) {
      if (abortSignal.aborted) throw new Error('ABORTED');
      onHighlightBlock(block.id);

      switch (block.kind) {
        case 'move': {
          const pwm = speedToPwm(block.speed || 'normal');
          const signed = block.moveDir === 'backward' ? -pwm : pwm;
          await stepPhysics(signed, signed, block.seconds ?? 1);
          break;
        }
        case 'turn': {
          const pwm = speedToPwm(block.speed || 'normal');
          const dir = block.turnDir || 'right';
          const dur = block.seconds ?? (dir === 'spin' ? 2 : 1);
          // On real hardware, scale 1.0s (~90° in sim) to the floor-calibrated turn90Seconds!
          const hwDur = Math.max(0.1, Math.round(dur * turn90Seconds * 100) / 100);
          if (dir === 'left') {
            await stepPhysics(-pwm, pwm, dur, undefined, hwDur);
          } else {
            await stepPhysics(pwm, -pwm, dur, undefined, hwDur);
          }
          break;
        }
        case 'stop': {
          updateState((prev) => ({ ...prev, leftSpeed: 0, rightSpeed: 0 }));
          if (useRealHw) await hardware.setMotors(0, 0);
          await sleepAbortable(180, abortSignal);
          break;
        }
        case 'led': {
          const side = block.ledSide || 'both';
          const rgb = hexToRgb(block.colorHex);
          summary.ledColorsUsed.add((block.colorHex || '#f46b87').toLowerCase());
          if (side === 'left' || side === 'right') {
            summary.leftRightSplitUsed = true;
          }
          updateState((prev) => ({
            ...prev,
            leftLed: side === 'both' || side === 'left' ? rgb : prev.leftLed,
            rightLed: side === 'both' || side === 'right' ? rgb : prev.rightLed,
          }));
          if (useRealHw) await hardware.setLeds(side, rgb);
          await sleepAbortable(Math.round(220 * timeScale), abortSignal);
          break;
        }
        case 'ledOff': {
          const off = { r: 0, g: 0, b: 0 };
          updateState((prev) => ({ ...prev, leftLed: off, rightLed: off }));
          if (useRealHw) await hardware.setLeds('both', off);
          await sleepAbortable(160, abortSignal);
          break;
        }
        case 'note': {
          const noteKey = block.noteName || 'C4';
          const info = NOTE_FREQUENCIES[noteKey] || NOTE_FREQUENCIES.C4;
          const ms = Math.round((block.beats ?? 0.5) * 500);
          if (noteKey !== 'REST' && info.hz > 0) {
            summary.notesPlayed += 1;
            summary.notesSequence.push(noteKey);
            updateState((prev) => ({ ...prev, buzzerHz: info.hz }));
            playSimTone(info.hz, ms, simAudio);
            if (useRealHw) await hardware.playTone(info.hz, ms);
          }
          await sleepAbortable(ms + 40, abortSignal);
          updateState((prev) => ({ ...prev, buzzerHz: 0 }));
          break;
        }
        case 'song': {
          const songKey = block.song || 'twinkle';
          const songDef = JUKEBOX_SONGS[songKey] || JUKEBOX_SONGS.twinkle;
          summary.songsPlayed.add(songKey);
          for (const step of songDef.notes) {
            if (abortSignal.aborted) throw new Error('ABORTED');
            summary.notesPlayed += 1;
            if (step.ledHex) {
              const rgb = hexToRgb(step.ledHex);
              summary.ledColorsUsed.add(step.ledHex.toLowerCase());
              updateState((prev) => ({ ...prev, leftLed: rgb, rightLed: rgb }));
              if (useRealHw) await hardware.setLeds('both', rgb);
            }
            updateState((prev) => ({ ...prev, buzzerHz: step.hz }));
            playSimTone(step.hz, step.ms, simAudio);
            if (useRealHw) await hardware.playTone(step.hz, step.ms);
            await sleepAbortable(step.ms + 35, abortSignal);
          }
          updateState((prev) => ({ ...prev, buzzerHz: 0 }));
          break;
        }
        case 'sfx': {
          const sfxKey = block.sfx || 'happyChirp';
          const seq = SFX_SEQUENCES[sfxKey] || SFX_SEQUENCES.happyChirp;
          summary.sfxPlayed.add(sfxKey);
          for (const n of seq.notes) {
            updateState((prev) => ({ ...prev, buzzerHz: n.hz }));
            playSimTone(n.hz, n.ms, simAudio);
            if (useRealHw) await hardware.playTone(n.hz, n.ms);
            await sleepAbortable(n.ms + 25, abortSignal);
          }
          updateState((prev) => ({ ...prev, buzzerHz: 0 }));
          break;
        }
        case 'wait': {
          await sleepAbortable(Math.round((block.seconds ?? 1) * 1000 * timeScale), abortSignal);
          break;
        }
        case 'repeat': {
          const count = Math.max(1, Math.min(12, block.repeatCount ?? 4));
          summary.maxRepeatCount = Math.max(summary.maxRepeatCount, count);
          if (depth > 0) summary.usedNestedLoop = true;
          for (let i = 0; i < count; i++) {
            await runList(block.children || [], depth + 1);
          }
          break;
        }
        case 'driveUntil': {
          const cond = block.condition || 'obstacleNear';
          const threshold = block.distanceThresholdCm ?? 18;
          summary.usedSensorCondition.add(cond);
          const pwm = speedToPwm(block.speed || 'normal');
          // Built-in 5-second safety timeout so real floor mBot never runs away under a sofa!
          await stepPhysics(pwm, pwm, 5.0, { cond, thresholdCm: threshold });
          break;
        }
        case 'waitUntil': {
          const cond = block.condition || 'loudSound';
          const threshold = block.distanceThresholdCm ?? thresholds.ultrasonicThresholdCm;
          summary.usedSensorCondition.add(cond);
          await waitForSensorCondition(cond, threshold);
          break;
        }
        case 'waitWord': {
          const word = (block.triggerWord || 'go').trim().toLowerCase() || 'go';
          await waitForWordTrigger(word);
          break;
        }
        case 'ifSensor': {
          const cond = block.condition || 'obstacleNear';
          const threshold = block.distanceThresholdCm ?? thresholds.ultrasonicThresholdCm;
          summary.usedSensorCondition.add(cond);
          // Sync virtual sensors right before evaluating
          const env = getArenaEnv();
          const cur = getState();
          const virt = computeVirtualSensors(
            cur.x,
            cur.y,
            cur.angleDeg,
            env.toyProps,
            env.trackMode,
            env.roomDark,
            Boolean(env.roomLoud)
          );
          const evalState: LiveBotState = useRealHw
            ? cur
            : {
                ...cur,
                ultrasonicCm: virt.ultrasonicCm,
                lineValue: virt.lineValue,
                lightLevel: virt.lightLevel,
                soundLevel: virt.soundLevel,
              };
          if (checkCondition(cond, threshold, evalState, thresholds)) {
            await runList(block.children || [], depth + 1);
          } else {
            await sleepAbortable(120, abortSignal);
          }
          break;
        }
      }
    }
  };

  const waitForSensorCondition = async (cond: SensorCondition, thresholdCm: number) => {
    onWaitingForSensor?.(cond);
    try {
      const maxTicks = 2000; // ~120s safety timeout
      for (let i = 0; i < maxTicks; i++) {
        if (abortSignal.aborted) throw new Error('ABORTED');
        const env = getArenaEnv();
        const cur = getState();
        const virt = computeVirtualSensors(
          cur.x,
          cur.y,
          cur.angleDeg,
          env.toyProps,
          env.trackMode,
          env.roomDark,
          Boolean(env.roomLoud)
        );
        const evalState: LiveBotState = useRealHw
          ? cur
          : {
              ...cur,
              ultrasonicCm: virt.ultrasonicCm,
              lineValue: virt.lineValue,
              lightLevel: virt.lightLevel,
              soundLevel: virt.soundLevel,
            };
        if (checkCondition(cond, thresholdCm, evalState, thresholds)) {
          return;
        }
        await sleepAbortable(60, abortSignal);
      }
    } finally {
      onWaitingForSensor?.(null);
    }
  };

  const waitForWordTrigger = async (word: string) => {
    const clean = word.trim().toLowerCase() || 'go';
    onWaitingForWord?.(clean);
    try {
      if (waitForSpokenWord) {
        await waitForSpokenWord(clean, abortSignal);
      } else {
        await sleepAbortable(100, abortSignal);
      }
      summary.wordsTriggered.add(clean);
    } finally {
      onWaitingForWord?.(null);
    }
  };

  try {
    if (startTrigger === 'spokenWord') {
      await waitForWordTrigger(startWord);
    } else if (startTrigger && startTrigger !== 'runClick') {
      summary.usedSensorCondition.add(startTrigger);
      await waitForSensorCondition(startTrigger, thresholds.ultrasonicThresholdCm);
    }
    await runList(blocks, 0);
  } finally {
    onWaitingForSensor?.(null);
    onWaitingForWord?.(null);
    onHighlightBlock(null);
    updateState((prev) => ({ ...prev, leftSpeed: 0, rightSpeed: 0, buzzerHz: 0 }));
    if (useRealHw) {
      await hardware.stopAll();
    }
  }

  // Final check if robot ended peacefully near a toy prop
  const endState = getState();
  if (endState.ultrasonicCm <= 26) {
    summary.stoppedNearToy = true;
  }

  return summary;
}
