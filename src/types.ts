export type ToyFriendId = 'chicky' | 'enid' | 'octy' | 'lamby';

export interface ToyFriend {
  id: ToyFriendId;
  name: string;
  emoji: string;
  role: string;
  color: string;
  softBg: string;
  gif: string;
  pose: string;
  celebration: string;
  cheer: string;
}

export type ConnectionMode = 'disconnected' | 'usb' | 'bluetooth';

export type ChassisSkin = 'classic' | 'rainbow' | 'galaxy' | 'dino' | 'mermaid';

export interface MbotCalibration {
  botName: string;
  commanderName: string;
  chassisColor: 'blue' | 'pink';
  chassisSkin?: ChassisSkin;
  botHat: string;
  swapMotors: boolean;
  invertLeft: boolean;
  invertRight: boolean;
  turn90Seconds?: number; // Real-floor calibrated seconds for a 90° right-angle turn (default 0.55s)
  ultrasonicPort: number; // default 3
  linePort: number;       // default 2
  lightPort: number;      // default 6 (onboard) or 1..4 (external Left Light Sensor)
  lightRightPort?: number; // 0 = none, 1..4 = external Right Light Sensor (Dual Light-Chaser)
  soundPort?: number;     // default 4 (Light & Sound add-on Me Sound Sensor)
  extLedPort?: number;    // 0 = none, 1..4 = external Me RGB LED module port
  soundThreshold?: number;        // 50..800 loudness trigger level (default 220)
  lightThreshold?: number;        // 80..900 dark/bright cutoff (default 380)
  ultrasonicThresholdCm?: number; // 8..60 cm "near" default distance (default 20)
  simAudio: boolean;
  voiceEnabled: boolean;
  preferredVoiceName?: string;
  readQuestionOnly?: boolean;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ArenaToyProp {
  id: ToyFriendId;
  x: number; // 0..400 arena coords
  y: number; // 0..320 arena coords
}

export interface ArenaCollectible {
  id: string;
  x: number;
  y: number;
  icon: string;
  label: string;
}

export interface LiveBotState {
  // Actuators
  leftSpeed: number;   // -255..255
  rightSpeed: number;  // -255..255
  leftLed: RgbColor;
  rightLed: RgbColor;
  buzzerHz: number;
  // Sensors (either from real hardware when connected, or virtual arena when offline)
  ultrasonicCm: number; // 2..400 cm
  lineValue: number;    // 0: both black, 1: left black, 2: right black, 3: both white
  lightLevel: number;   // 0..1023 (Left or Onboard Light Sensor)
  lightRightLevel?: number; // 0..1023 (optional Right Light Sensor for Dual Light-Chaser)
  soundLevel: number;   // 0..1023 (Me Sound Sensor loudness)
  buttonPressed: boolean;
  // 2D Virtual Arena pose
  x: number;            // 0..400
  y: number;            // 0..320
  angleDeg: number;     // 0 = facing right, -90 = facing up
  trail: Array<{ x: number; y: number; color: string }>;
}

export type BlockKind =
  | 'move'
  | 'turn'
  | 'stop'
  | 'led'
  | 'ledOff'
  | 'note'
  | 'song'
  | 'sfx'
  | 'wait'
  | 'repeat'
  | 'driveUntil'
  | 'waitUntil'
  | 'waitWord'
  | 'ifSensor';

export type MoveDirection = 'forward' | 'backward';
export type TurnDirection = 'left' | 'right' | 'spin';
export type SpeedPreset = 'gentle' | 'normal' | 'turbo';
export type LedSide = 'both' | 'left' | 'right';
export type SfxKind =
  | 'happyChirp'
  | 'siren'
  | 'victory'
  | 'bark'
  | 'lullaby'
  | 'boop'
  | 'beepHorn'
  | 'drumRoll';

export type SongKind =
  | 'twinkle'
  | 'littleLamb'
  | 'odeToJoy'
  | 'iceCreamVan'
  | 'happyBirthday'
  | 'spaceMarch';

export type SensorCondition =
  | 'obstacleNear'
  | 'pathClear'
  | 'onBlackLine'
  | 'darkRoom'
  | 'brightRoom'
  | 'loudSound'
  | 'quietRoom';

export type StartTrigger = 'runClick' | 'spokenWord' | SensorCondition;

export interface SensorThresholds {
  soundThreshold: number;
  lightThreshold: number;
  ultrasonicThresholdCm: number;
}

export interface BlockItem {
  id: string;
  kind: BlockKind;
  // Move / Turn
  moveDir?: MoveDirection;
  turnDir?: TurnDirection;
  speed?: SpeedPreset;
  seconds?: number;
  // LED
  ledSide?: LedSide;
  colorHex?: string;
  colorName?: string;
  // Sound & Music
  noteName?: string;
  beats?: number;
  sfx?: SfxKind;
  song?: SongKind;
  // Loops & Sensors
  repeatCount?: number;
  condition?: SensorCondition;
  distanceThresholdCm?: number;
  triggerWord?: string;
  children?: BlockItem[];
}

export interface MissionStepCheck {
  id: string;
  label: string;
  check: (summary: MissionCheckSummary) => boolean;
}

export interface MissionCheckSummary {
  usedBlockKinds: BlockKind[];
  totalTopBlocks: number;
  allFlattenedBlocks: BlockItem[];
  ledColorsUsed: Set<string>;
  leftRightSplitUsed: boolean;
  notesPlayed: number;
  notesSequence: string[];
  songsPlayed: Set<SongKind>;
  sfxPlayed: Set<SfxKind>;
  maxRepeatCount: number;
  usedNestedLoop: boolean;
  usedSensorCondition: Set<SensorCondition>;
  wordsTriggered: Set<string>;
  distanceTravelledCm: number;
  totalTurnDegrees: number;
  stoppedNearToy: boolean;
  stoppedOnBlackLine: boolean;
  collectiblesFound: number;
  totalCollectibles: number;
  ranOnRealBot: boolean;
}

export interface Mission {
  id: string;
  worldId: number;
  order: number;
  title: string;
  host: ToyFriendId;
  starsReward: number;
  isMusicQuest?: boolean;
  isBugBuster?: boolean;
  sheetMusicGuide?: Array<{ note: string; label: string; color: string }>;
  conceptLabel?: string;
  learnFact?: string;
  checklist?: MissionStepCheck[];
  defaultStartTrigger?: StartTrigger;
  defaultStartWord?: string;
  story: string;
  goalText: string;
  floorTip: string; // Real-world living room challenge with her toys & mBot!
  hint: string;
  arenaSetup: {
    roomDark?: boolean;
    roomLoud?: boolean;
    showBlackTrack?: 'none' | 'lineEdge' | 'ovalTrack';
    toyProps: ArenaToyProp[];
    collectibles?: ArenaCollectible[];
    startX?: number;
    startY?: number;
    startAngleDeg?: number;
  };
  starterBlocks: BlockItem[];
  evaluate: (summary: MissionCheckSummary) => { passed: boolean; feedback: string };
}

export interface WorldDef {
  id: number;
  title: string;
  subtitle: string;
  icon: string;
  host: ToyFriendId;
  badgeColor: string;
  conceptTag: string;
}

export interface SavedInvention {
  id: string;
  title: string;
  createdAt: string;
  host: ToyFriendId;
  blocks: BlockItem[];
}

export interface StickerBadge {
  id: string;
  name: string;
  icon: string;
  friend: ToyFriendId;
  description: string;
  quote: string;
  unlockCheck: (profile: UserProgress) => boolean;
}

export interface FloorGameCard {
  id: string;
  title: string;
  icon: string;
  host: ToyFriendId;
  starsReward: number;
  itemsNeeded: string[];
  steps: string[];
  codingIdea: string;
  starterBlocks?: BlockItem[];
}

export interface UserProgress {
  stars: number;
  completedMissionIds: string[];
  missionStars?: Record<string, number>;
  completedFloorGameIds?: string[];
  bowlingBest?: number;
  simonBest?: number;
  dailyCompletedDate?: string;
  dailyStreak?: number;
  savedInventions: SavedInvention[];
  petHappiness: number;
  cockpitVisits: number;
  realBotConnectedEver: boolean;
  unlockedHats: string[];
}
