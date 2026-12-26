import { describe, expect, it } from 'vitest';
import { MbotHardwareDriver } from '../lib/mbotHardware';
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
  simAudio: false,
  voiceEnabled: false,
};

describe('MbotHardwareDriver Makeblock FF 55 Protocol', () => {
  it('encodes LEDs, Tone, and Motors (with M1 mirroring & calibration) accurately', async () => {
    const sent: Uint8Array[] = [];
    const driver = new MbotHardwareDriver(BASE_CAL);

    // Attach mock BLE TX characteristic so enqueuePacket writes into `sent`
    const internal = driver as unknown as {
      mode: string;
      bleTxChar: {
        properties: { write: boolean; writeWithoutResponse: boolean; notify: boolean };
        writeValueWithoutResponse: (p: Uint8Array) => Promise<void>;
      };
    };
    internal.mode = 'bluetooth';
    internal.bleTxChar = {
      properties: { write: true, writeWithoutResponse: true, notify: false },
      writeValueWithoutResponse: async (pkt: Uint8Array) => {
        sent.push(new Uint8Array(pkt));
      },
    };

    // 1. LEDs (both, RGB 20, 224, 112) -> FF 55 09 00 02 08 07 02 00 14 E0 70
    await driver.setLeds('both', { r: 20, g: 224, b: 112 });
    expect([...sent[0]]).toEqual([0xff, 0x55, 0x09, 0x00, 0x02, 0x08, 0x07, 0x02, 0x00, 20, 224, 112]);

    // 2. Tone 523Hz (0x020B), 150ms (0x0096) -> FF 55 07 00 02 22 0B 02 96 00
    await driver.playTone(523, 150);
    expect([...sent[1]]).toEqual([0xff, 0x55, 0x07, 0x00, 0x02, 0x22, 0x0b, 0x02, 0x96, 0x00]);

    // 3. Motors forward (155, 155) -> DEV_MOTOR (0x0A): M1 (port 9) = -155 (0xFF65), M2 (port 10) = +155 (0x009B)
    await driver.setMotors(155, 155);
    expect([...sent[2]]).toEqual([0xff, 0x55, 0x06, 0x00, 0x02, 0x0a, 0x09, 0x65, 0xff]);
    expect([...sent[3]]).toEqual([0xff, 0x55, 0x06, 0x00, 0x02, 0x0a, 0x0a, 0x9b, 0x00]);
  });

  it('parses real mBot v06.01.107 version string, float sensors, and callOK frames', () => {
    const snapshots: Array<{ ultrasonicCm?: number; lineValue?: number; lightLevel?: number; buttonPressed?: boolean }> = [];
    const driver = new MbotHardwareDriver(BASE_CAL, (snap) => snapshots.push(snap));

    const internal = driver as unknown as {
      handleIncomingBytes: (b: Uint8Array) => void;
      firmwareResponded: boolean;
    };

    // Exact hex stream captured live from your physical mBot v06.01.107!
    const liveHex =
      '56657273696f6e3a2030362e30312e3130370d0a' + // "Version: 06.01.107\r\n"
      'ff5510040930362e30312e3130370d0a' +         // string version frame
      'ff5511020000c8430d0a' +                     // ultrasonic = 400.0 cm
      'ff551302008029440d0a' +                     // light = 678.0
      'ff551202000040400d0a' +                     // line = 3.0
      'ff550d0a';                                  // callOK

    const bytes = new Uint8Array(liveHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
    internal.handleIncomingBytes(bytes);

    expect(internal.firmwareResponded).toBe(true);
    expect(snapshots).toEqual([
      { ultrasonicCm: 400 },
      { lightLevel: 678 },
      { lineValue: 3 },
    ]);
  });

  it('triggers onBrownout when disconnecting unexpectedly right after a motor command', async () => {
    let brownouts = 0;
    const driver = new MbotHardwareDriver(BASE_CAL, undefined, undefined, () => {
      brownouts += 1;
    });
    const internal = driver as unknown as {
      mode: string;
      bleTxChar: {
        properties: { write: boolean; writeWithoutResponse: boolean; notify: boolean };
        writeValueWithoutResponse: (p: Uint8Array) => Promise<void>;
      };
      cleanupDisconnected: () => void;
    };
    internal.mode = 'bluetooth';
    internal.bleTxChar = {
      properties: { write: true, writeWithoutResponse: true, notify: false },
      writeValueWithoutResponse: async () => {},
    };

    await driver.setMotors(155, 155);
    internal.cleanupDisconnected();
    expect(brownouts).toBe(1);

    // Manual disconnect should NOT trigger a brownout alert
    internal.mode = 'bluetooth';
    await driver.setMotors(155, 155);
    await driver.disconnect();
    expect(brownouts).toBe(1);
  });

  it('mirrors LEDs to external Add-On RGB port and parses Me Sound Sensor floats', async () => {
    const sent: Uint8Array[] = [];
    const snapshots: Array<{ soundLevel?: number }> = [];
    const driver = new MbotHardwareDriver(
      { ...BASE_CAL, soundPort: 4, extLedPort: 1 },
      (snap) => snapshots.push(snap)
    );

    const internal = driver as unknown as {
      mode: string;
      bleTxChar: {
        properties: { write: boolean; writeWithoutResponse: boolean; notify: boolean };
        writeValueWithoutResponse: (p: Uint8Array) => Promise<void>;
      };
      handleIncomingBytes: (b: Uint8Array) => void;
    };
    internal.mode = 'bluetooth';
    internal.bleTxChar = {
      properties: { write: true, writeWithoutResponse: true, notify: false },
      writeValueWithoutResponse: async (pkt: Uint8Array) => {
        sent.push(new Uint8Array(pkt));
      },
    };

    await driver.setLeds('both', { r: 255, g: 120, b: 0 });
    expect(sent).toHaveLength(2);
    // Onboard LEDs (port 7, slot 2, idx 0)
    expect([...sent[0]]).toEqual([0xff, 0x55, 0x09, 0x00, 0x02, 0x08, 0x07, 0x02, 0x00, 255, 120, 0]);
    // External Add-On RGB LED module (port 1, slot 2, idx 0)
    expect([...sent[1]]).toEqual([0xff, 0x55, 0x09, 0x00, 0x02, 0x08, 0x01, 0x02, 0x00, 255, 120, 0]);

    // Sound sensor frame: IDX_SOUND = 0x14, float 512.0 (0x00 0x00 0x00 0x44 LE)
    // Right light sensor frame: IDX_LIGHT_RIGHT = 0x15, float 640.0 (0x00 0x00 0x20 0x44 LE)
    const sensorHex = 'ff551402000000440d0aff551502000020440d0a';
    const bytes = new Uint8Array(sensorHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
    internal.handleIncomingBytes(bytes);
    expect(snapshots).toEqual([{ soundLevel: 512 }, { lightRightLevel: 640 }]);
  });
});
