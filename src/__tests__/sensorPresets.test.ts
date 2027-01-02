import { describe, expect, it } from 'vitest';
import {
  computeDualLightSteer,
  findAnalogPortWarnings,
  findPortConflicts,
  matchSensorPresetId,
  sanitizeCalibrationPorts,
  SENSOR_CONFIG_PRESETS,
} from '../data/sensorPresets';
import type { MbotCalibration } from '../types';

const BASE_CAL: MbotCalibration = {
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
  soundPort: 4,
  extLedPort: 0,
  simAudio: false,
  voiceEnabled: false,
};

describe('Sensor Wiring Presets & Port Conflict Detection', () => {
  it('defines 6 conflict-free mBot sensor presets with instructions', () => {
    expect(SENSOR_CONFIG_PRESETS).toHaveLength(6);
    for (const preset of SENSOR_CONFIG_PRESETS) {
      expect(preset.steps.length).toBeGreaterThanOrEqual(4);
      expect(preset.partsNeeded.length).toBeGreaterThanOrEqual(2);
      const cal: MbotCalibration = { ...BASE_CAL, ...preset.ports };
      expect(findPortConflicts(cal), `${preset.id} should have no port conflicts`).toEqual([]);
      expect(
        findAnalogPortWarnings(cal),
        `${preset.id} must only put Light/Sound analog sensors on Port 3, 4, or 6`
      ).toEqual([]);
      expect(matchSensorPresetId(cal)).toBe(preset.id);
    }
  });

  it('flags analog sensors assigned to digital-only Ports 1 or 2 and auto-migrates stale saved settings', () => {
    const bad: MbotCalibration = { ...BASE_CAL, lightPort: 1, soundPort: 2 };
    expect(findAnalogPortWarnings(bad)).toHaveLength(2);

    const fixed = sanitizeCalibrationPorts(bad);
    expect(findAnalogPortWarnings(fixed)).toEqual([]);
    expect(fixed.lightPort).toBe(6);
    expect(fixed.soundPort).toBe(4);

    // Old Side-by-Side preset auto-migrates cleanly to Ultrasonic P1, Light P3, Sound P4
    const oldSideBySide: MbotCalibration = {
      ...BASE_CAL,
      ultrasonicPort: 3,
      linePort: 2,
      lightPort: 1,
      soundPort: 4,
      extLedPort: 0,
    };
    const migrated = sanitizeCalibrationPorts(oldSideBySide);
    expect(findAnalogPortWarnings(migrated)).toEqual([]);
    expect(findPortConflicts(migrated)).toEqual([]);
    expect(matchSensorPresetId(migrated)).toBe('side-by-side');
  });

  it('detects when two sensors are assigned to the same RJ25 port', () => {
    const conflicted: MbotCalibration = {
      ...BASE_CAL,
      ultrasonicPort: 3,
      soundPort: 3,
      extLedPort: 1,
      linePort: 2,
      lightPort: 6,
    };
    const conflicts = findPortConflicts(conflicted);
    expect(conflicts).toEqual([{ port: 3, sensors: ['Ultrasonic', 'Sound Sensor'] }]);
    expect(matchSensorPresetId(conflicted)).toBeNull();
  });

  it('steers Left, Right, Forward, or Wait based on dual light sensor readings', () => {
    expect(computeDualLightSteer(750, 420, 400, true).action).toBe('left');
    expect(computeDualLightSteer(420, 780, 400, true).action).toBe('right');
    expect(computeDualLightSteer(710, 700, 400, true).action).toBe('forward');
    expect(computeDualLightSteer(220, 210, 400, true).action).toBe('wait');
    expect(computeDualLightSteer(600, 100, 400, false).action).toBe('forward');
    expect(computeDualLightSteer(200, 900, 400, false).action).toBe('wait');
  });
});
