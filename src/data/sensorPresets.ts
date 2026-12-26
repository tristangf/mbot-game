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
    bestFor: 'Light Sensor on Left (Port 1) + Sound Sensor on Right (Port 4), keeping Ultrasonic & Line Follower!',
    description:
      'Mounts the External Me Light Sensor on one side of mBot (Port 1) and the Me Sound Sensor on the opposite side (Port 4) while keeping all standard sensors plugged in!',
    partsNeeded: [
      '1× External Me Light Sensor (Left side → Port 1)',
      '1× Me Sound Sensor (Right side → Port 4)',
      'Me Ultrasonic Sensor (Port 3) + Me Line Follower (Port 2)',
      '2× extra RJ25 cables (uses built-in onboard RGB LEDs)',
    ],
    steps: [
      'Switch mBot power OFF first.',
      'Mount the External Me Light Sensor on the LEFT side of mBot and plug it into Port 1.',
      'Keep the Me Line Follower plugged into Port 2.',
      'Keep the Me Ultrasonic Sensor plugged into Port 3.',
      'Mount the Me Sound Sensor on the RIGHT side of mBot and plug it into Port 4.',
      'Click "Apply This Configuration" — mBot uses its built-in 2× RGB LEDs and reads Light from Port 1 + Sound from Port 4!',
    ],
    ports: {
      ultrasonicPort: 3,
      linePort: 2,
      lightPort: 1,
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
      'Uses BOTH Me Light Sensors from the Add-On Pack (Left on Port 3 + Right on Port 4) plus Sound Sensor on Port 2 and 4-LED RGB Headlights on Port 1!',
    partsNeeded: [
      '2× Me Light Sensors (Left & Right from Add-On Pack)',
      '1× Me RGB LED (4-LED headlight strip)',
      '1× Me Sound Sensor (clap turbo boost)',
      '4× RJ25 cables',
    ],
    steps: [
      'Switch mBot power OFF first.',
      'Plug the Me RGB LED (4-LED strip) into Port 1 as a bright front headlight.',
      'Plug the Me Sound Sensor into Port 2 (you can mount it on the back or side!).',
      'Plug the LEFT Me Light Sensor into Port 3 (angled slightly forward-left on the front bracket).',
      'Plug the RIGHT Me Light Sensor into Port 4 (angled slightly forward-right on the front bracket).',
      'Click "Apply This Configuration", then open Floor Games → Torch-Chaser Live Game and shine a torch left or right!',
    ],
    ports: {
      ultrasonicPort: 0,
      linePort: 0,
      lightPort: 3,
      lightRightPort: 4,
      soundPort: 2,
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
      'Official Makeblock Scorpion wiring: glowing RGB tail on Port 1, Sound Sensor on Port 2, Ultrasonic eyes on Port 3, and External Light Sensor on Port 4.',
    partsNeeded: [
      'Me RGB LED (mounted on the curved scorpion tail)',
      'Me Sound Sensor (clap ears)',
      'Me Ultrasonic Sensor (front scorpion eyes)',
      'External Me Light Sensor (rear/top light detector)',
    ],
    steps: [
      'Switch mBot power OFF.',
      'Plug the Me RGB LED (glowing tail) into Port 1.',
      'Unplug the Line Follower from Port 2 and plug the Me Sound Sensor into Port 2.',
      'Plug the Me Ultrasonic Sensor into Port 3 at the front.',
      'Plug the External Me Light Sensor into Port 4.',
      'Click "Apply This Configuration" — Line Follower polling is automatically paused so Port 2 belongs solely to the Sound Sensor!',
    ],
    ports: {
      ultrasonicPort: 3,
      linePort: 0,
      lightPort: 4,
      lightRightPort: 0,
      soundPort: 2,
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
