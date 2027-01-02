import type { MbotCalibration } from '../types';

export interface SensorConfigPreset {
  id: string;
  name: string;
  badge: string;
  icon: string;
  bestFor: string;
  description: string;
  partsNeeded: string[];
  steps: string[];
  ports: {
    ultrasonicPort: number; // 0 = unplugged, 1..4
    linePort: number;       // 0 = unplugged, 1..4
    lightPort: number;      // 6 = onboard, 1..4 = external Left Light Sensor
    lightRightPort: number; // 0 = none, 1..4 = external Right Light Sensor
    soundPort: number;      // 0 = unplugged, 1..4
    extLedPort: number;     // 0 = none, 1..4
  };
}

export const SENSOR_CONFIG_PRESETS: SensorConfigPreset[] = [
  {
    id: 'classic',
    name: 'Classic mBot (Standard)',
    badge: 'Worlds 1–6',
    icon: '🤖',
    bestFor: 'Everyday driving, obstacle avoidance, black-tape tracks & onboard night-light',
    description:
      'The factory Makeblock mBot setup using only the sensors that came in the main mBot box.',
    partsNeeded: [
      'Me Ultrasonic Sensor (eyes)',
      'Me Line Follower (underneath front)',
      '2× RJ25 cables (standard mBot cables)',
    ],
    steps: [
      'Switch mBot power OFF before plugging or unplugging cables.',
      'Plug the Me Line Follower (under the nose) into Port 2.',
      'Plug the Me Ultrasonic Sensor (robot eyes) into Port 3.',
      'Leave Port 1 and Port 4 free — mBot automatically uses its built-in Onboard Light Sensor (Port 6) and 2 onboard RGB LEDs!',
      'Click "Apply This Configuration" below, switch mBot ON, and connect!',
    ],
    ports: {
      ultrasonicPort: 3,
      linePort: 2,
      lightPort: 6,
      lightRightPort: 0,
      soundPort: 0,
      extLedPort: 0,
    },
  },
  {
    id: 'all-in-one',
    name: 'Light & Sound All-In-One',
    badge: 'Recommended for World 7',
    icon: '💡',
    bestFor: 'All 7 Worlds without ever unplugging your Ultrasonic eyes or Line Follower!',
    description:
      'Keeps the classic Ultrasonic & Line Follower plugged in while adding the Sound Sensor and 4-LED RGB strip in the two spare ports.',
    partsNeeded: [
      'Me RGB LED (4-LED strip from Add-On Pack)',
      'Me Sound Sensor (microphone from Add-On Pack)',
      'Me Ultrasonic Sensor + Me Line Follower (already on mBot)',
      '2× extra RJ25 cables from the Add-On Pack',
    ],
    steps: [
      'Switch mBot power OFF first.',
      'Plug the Add-On Me RGB LED (4-LED strip) into Port 1 and mount it on the front or top beam.',
      'Keep the Me Line Follower plugged into Port 2.',
      'Keep the Me Ultrasonic Sensor plugged into Port 3.',
      'Plug the Me Sound Sensor (blue microphone module) into Port 4.',
      'mBot uses its built-in Onboard Light Sensor (Port 6) for dark/bright room & torch missions — zero cable swapping needed!',
    ],
    ports: {
      ultrasonicPort: 3,
      linePort: 2,
      lightPort: 6,
      lightRightPort: 0,
      soundPort: 4,
      extLedPort: 1,
    },
  },
  {
    id: 'side-by-side',
    name: 'Side-by-Side Light & Sound',
    badge: '1 Left + 1 Right',
    icon: '⚖️',
    bestFor: 'External Light on Left (Port 3 ⚫) + Sound on Right (Port 4 ⚫), keeping Ultrasonic (Port 1) & Line (Port 2)!',
    description:
      'Mounts the External Me Light Sensor on one side and Me Sound Sensor on the other using mCore’s two Black Analog ports (Ports 3 & 4), while Ultrasonic moves to Port 1!',
    partsNeeded: [
      '1× External Me Light Sensor (Black tag → Port 3 ⚫)',
      '1× Me Sound Sensor (Black tag → Port 4 ⚫)',
      'Me Ultrasonic Sensor (Yellow tag → Port 1) + Me Line Follower (Blue tag → Port 2)',
      'Uses mBot’s built-in 2× Onboard RGB LEDs',
    ],
    steps: [
      'Switch mBot power OFF first.',
      'Important mCore rule: Black-tag analog sensors (Light & Sound) ONLY work on Port 3 & Port 4 (Ports 1 & 2 are digital-only!).',
      'Move Me Ultrasonic Sensor (yellow tag) from Port 3 into Port 1.',
      'Keep Me Line Follower (blue tag) plugged into Port 2.',
      'Plug External Me Light Sensor (Left side, black tag) into Port 3.',
      'Plug Me Sound Sensor (Right side, black tag) into Port 4, then click "Apply This Configuration"!',
    ],
    ports: {
      ultrasonicPort: 1,
      linePort: 2,
      lightPort: 3,
      lightRightPort: 0,
      soundPort: 4,
      extLedPort: 0,
    },
  },
  {
    id: 'light-chaser',
    name: 'Dual-Light Torch Chaser!',
    badge: 'Add-On Build #1',
    icon: '🔦',
    bestFor: 'Torch-Chaser Live Game! Steers Left & Right automatically toward a flashlight!',
    description:
      'Uses BOTH Black-tag Me Light Sensors on mCore’s two Analog ports (Left on Port 3 ⚫ + Right on Port 4 ⚫), plus 4-LED RGB Headlights on Port 1 and Ultrasonic on Port 2!',
    partsNeeded: [
      '2× Me Light Sensors (Left → Port 3 ⚫, Right → Port 4 ⚫)',
      '1× Me RGB LED 4-LED strip (Yellow tag → Port 1)',
      'Optional: Me Ultrasonic Sensor (Yellow tag → Port 2)',
      '3–4× RJ25 cables',
    ],
    steps: [
      'Switch mBot power OFF first.',
      'Plug the Me RGB LED (4-LED strip, yellow tag) into Port 1 as a bright front headlight.',
      'Plug Me Ultrasonic Sensor into Port 2 (or leave Port 2 free — Sound Sensor is unplugged because Ports 3 & 4 are mCore’s only two analog ports!).',
      'Plug the LEFT Me Light Sensor (black tag) into Port 3 (angled slightly forward-left).',
      'Plug the RIGHT Me Light Sensor (black tag) into Port 4 (angled slightly forward-right).',
      'Click "Apply This Configuration", then open Floor Games → Firefly Torch-Chaser Arena!',
    ],
    ports: {
      ultrasonicPort: 2,
      linePort: 0,
      lightPort: 3,
      lightRightPort: 4,
      soundPort: 0,
      extLedPort: 1,
    },
  },
  {
    id: 'scorpion',
    name: 'Cheeky Clap-Scorpion Robot',
    badge: 'Add-On Build #2',
    icon: '🦂',
    bestFor: 'Quest 7.2 (Enid’s Cheeky Clap-Scorpion) & obstacle-dodging clap games',
    description:
      'Scorpion wiring matched to mCore analog ports: RGB tail on Port 1, Ultrasonic eyes on Port 2, Sound Sensor on Port 3 ⚫, and External Light Sensor on Port 4 ⚫.',
    partsNeeded: [
      'Me RGB LED (Yellow tag → Port 1, curved scorpion tail)',
      'Me Ultrasonic Sensor (Yellow tag → Port 2, front scorpion eyes)',
      'Me Sound Sensor (Black tag → Port 3 ⚫, clap ears)',
      'External Me Light Sensor (Black tag → Port 4 ⚫)',
    ],
    steps: [
      'Switch mBot power OFF.',
      'Plug the Me RGB LED (glowing tail, yellow tag) into Port 1.',
      'Plug the Me Ultrasonic Sensor (yellow tag) into Port 2.',
      'Plug the Me Sound Sensor (black tag) into Analog Port 3.',
      'Plug the External Me Light Sensor (black tag) into Analog Port 4.',
      'Click "Apply This Configuration" — both Black-tag analog sensors are now on Ports 3 & 4!',
    ],
    ports: {
      ultrasonicPort: 2,
      linePort: 0,
      lightPort: 4,
      lightRightPort: 0,
      soundPort: 3,
      extLedPort: 1,
    },
  },
  {
    id: 'desk-lamp',
    name: 'Clap-On Smart Desk Lamp',
    badge: 'Add-On Build #3',
    icon: '🛋️',
    bestFor: 'Quest 7.1 (Magic Desk Lamp) & Quest 7.4 (Library Noise Guardian)',
    description:
      'Turns mBot into a bedside/desk smart lamp that switches on when you clap and adjusts to room darkness — no driving needed!',
    partsNeeded: [
      'Me RGB LED (4-LED strip inside the lamp shade)',
      'Me Sound Sensor (clap switch)',
      'External Me Light Sensor (auto night detector)',
    ],
    steps: [
      'Switch mBot power OFF.',
      'Plug the Me RGB LED (4-LED strip) into Port 1.',
      'Leave Port 2 empty (or unplug wheels if using the stationary lamp stand).',
      'Plug the Me Sound Sensor into Port 3.',
      'Plug the External Me Light Sensor into Port 4.',
      'Click "Apply This Configuration" — then clap your hands in Quest 7.1 to light up your desk lamp!',
    ],
    ports: {
      ultrasonicPort: 0,
      linePort: 0,
      lightPort: 4,
      lightRightPort: 0,
      soundPort: 3,
      extLedPort: 1,
    },
  },
];

export function matchSensorPresetId(cal: MbotCalibration): string | null {
  const soundPort = cal.soundPort ?? 4;
  const extLedPort = cal.extLedPort ?? 0;
  const lightRightPort = cal.lightRightPort ?? 0;
  for (const preset of SENSOR_CONFIG_PRESETS) {
    const p = preset.ports;
    if (
      cal.ultrasonicPort === p.ultrasonicPort &&
      cal.linePort === p.linePort &&
      cal.lightPort === p.lightPort &&
      lightRightPort === p.lightRightPort &&
      soundPort === p.soundPort &&
      extLedPort === p.extLedPort
    ) {
      return preset.id;
    }
  }
  return null;
}

export interface PortConflict {
  port: number;
  sensors: string[];
}

export function findPortConflicts(cal: MbotCalibration): PortConflict[] {
  const byPort = new Map<number, string[]>();
  const add = (port: number | undefined, label: string) => {
    if (!port || port < 1 || port > 4) return;
    const arr = byPort.get(port) ?? [];
    arr.push(label);
    byPort.set(port, arr);
  };
  add(cal.ultrasonicPort, 'Ultrasonic');
  add(cal.linePort, 'Line Follower');
  add(cal.lightPort, cal.lightRightPort ? 'Left Light' : 'External Light');
  add(cal.lightRightPort ?? 0, 'Right Light');
  add(cal.soundPort ?? 4, 'Sound Sensor');
  add(cal.extLedPort ?? 0, 'Add-On RGB LED');

  const conflicts: PortConflict[] = [];
  for (const [port, sensors] of byPort.entries()) {
    if (sensors.length > 1) {
      conflicts.push({ port, sensors });
    }
  }
  return conflicts.sort((a, b) => a.port - b.port);
}

/**
 * On Makeblock mCore (mBot v1 ATmega328P):
 * - Ports 1 & 2 are digital-only (D11/D12 and D9/D10) -> CANNOT read Black-tag analog sensors!
 * - Ports 3 & 4 have analog ADC pins (A2/A3 and A0/A1) -> REQUIRED for external Me Light & Me Sound sensors!
 * - Port 6 is the built-in Onboard Light Sensor (A6).
 */
export function findAnalogPortWarnings(cal: MbotCalibration): string[] {
  const warnings: string[] = [];
  if (cal.lightPort === 1 || cal.lightPort === 2) {
    warnings.push(
      `External Light Sensor is on Port ${cal.lightPort} (digital-only) — move it to Analog Port 3, Port 4, or Onboard Port 6!`
    );
  }
  if (cal.lightRightPort === 1 || cal.lightRightPort === 2) {
    warnings.push(
      `Right Light Sensor is on Port ${cal.lightRightPort} (digital-only) — move it to Analog Port 3 or Port 4!`
    );
  }
  const sp = cal.soundPort ?? 4;
  if (sp === 1 || sp === 2) {
    warnings.push(
      `Sound Sensor is on Port ${sp} (digital-only) — move it to Analog Port 3 or Port 4!`
    );
  }
  return warnings;
}

/**
 * Safely migrates any previously saved calibration that assigned Black-tag analog
 * sensors (Light / Sound) to mCore's digital-only Ports 1 or 2.
 */
export function sanitizeCalibrationPorts(cal: MbotCalibration): MbotCalibration {
  const next: MbotCalibration = { ...cal };
  const sp = next.soundPort ?? 4;

  // Migrate old Side-by-Side preset (Light on P1, Ultrasonic on P3, Sound on P4) -> fixed P1/P3/P4
  if (next.lightPort === 1 && next.ultrasonicPort === 3 && sp === 4 && !(next.extLedPort ?? 0)) {
    return { ...next, ultrasonicPort: 1, lightPort: 3, soundPort: 4 };
  }

  if (next.lightPort === 1 || next.lightPort === 2) {
    next.lightPort = 6; // Fall back to built-in Onboard Light Sensor
  }
  if (next.lightRightPort === 1 || next.lightRightPort === 2) {
    next.lightRightPort = 0;
  }
  if (sp === 1 || sp === 2) {
    const taken = new Set([next.lightPort, next.lightRightPort ?? 0]);
    if (!taken.has(4)) {
      next.soundPort = 4;
    } else if (!taken.has(3)) {
      next.soundPort = 3;
    } else {
      next.soundPort = 0;
    }
  }
  return next;
}

export function computeDualLightSteer(
  leftLight: number,
  rightLight: number,
  threshold: number,
  dualMode: boolean
): { leftMotor: number; rightMotor: number; action: 'left' | 'right' | 'forward' | 'wait' } {
  if (!dualMode) {
    if (leftLight >= threshold) {
      return { leftMotor: 140, rightMotor: 140, action: 'forward' };
    }
    return { leftMotor: 0, rightMotor: 0, action: 'wait' };
  }
  const brightest = Math.max(leftLight, rightLight);
  if (brightest < threshold) {
    return { leftMotor: 0, rightMotor: 0, action: 'wait' };
  }
  const diff = leftLight - rightLight;
  if (diff > 55) {
    return { leftMotor: 65, rightMotor: 155, action: 'left' };
  }
  if (diff < -55) {
    return { leftMotor: 155, rightMotor: 65, action: 'right' };
  }
  return { leftMotor: 145, rightMotor: 145, action: 'forward' };
}
