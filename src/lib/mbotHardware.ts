import type { ConnectionMode, MbotCalibration, RgbColor } from '../types';

// Minimal Web Serial & Web Bluetooth TypeScript declarations for ChromeOS / Chrome
interface WebSerialPort {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable?: ReadableStream<Uint8Array>;
  writable?: WritableStream<Uint8Array>;
}

interface WebBluetoothCharacteristic extends EventTarget {
  uuid: string;
  properties: {
    write: boolean;
    writeWithoutResponse: boolean;
    notify: boolean;
  };
  writeValueWithoutResponse?(value: Uint8Array | BufferSource): Promise<void>;
  writeValue?(value: Uint8Array | BufferSource): Promise<void>;
  startNotifications(): Promise<WebBluetoothCharacteristic>;
}

interface WebBluetoothService {
  getCharacteristics(): Promise<WebBluetoothCharacteristic[]>;
}

interface WebBluetoothServer {
  connected: boolean;
  connect(): Promise<WebBluetoothServer>;
  disconnect(): void;
  getPrimaryService(uuid: string): Promise<WebBluetoothService>;
  getPrimaryServices(): Promise<WebBluetoothService[]>;
}

interface WebBluetoothDevice extends EventTarget {
  name?: string;
  gatt?: WebBluetoothServer;
}

const IDX_VERSION = 0x10;
const IDX_ULTRASONIC = 0x11;
const IDX_LINE = 0x12;
const IDX_LIGHT = 0x13;
const IDX_SOUND = 0x14;
const IDX_LIGHT_RIGHT = 0x15;
const IDX_BUTTON_PUSH = 0x80;

const DEV_VERSION = 0;
const DEV_ULTRASONIC = 1;
const DEV_LIGHT = 3;
const DEV_SOUND = 7;
const DEV_RGBLED = 8;
const DEV_MOTOR = 10;
const DEV_LINEFOLLOWER = 17;
const DEV_TONE = 34;

const PORT_M1 = 9;
const PORT_M2 = 10;

const ACT_GET = 1;
const ACT_RUN = 2;

function int16Bytes(val: number): [number, number] {
  const clamped = Math.max(-255, Math.min(255, Math.round(val)));
  const buf = new ArrayBuffer(2);
  new DataView(buf).setInt16(0, clamped, true); // little-endian
  const u8 = new Uint8Array(buf);
  return [u8[0], u8[1]];
}

function uint16Bytes(val: number): [number, number] {
  const clamped = Math.max(0, Math.min(65535, Math.round(val)));
  return [clamped & 0xff, (clamped >> 8) & 0xff];
}

export interface SensorSnapshot {
  ultrasonicCm?: number;
  lineValue?: number;
  lightLevel?: number;
  lightRightLevel?: number;
  soundLevel?: number;
  buttonPressed?: boolean;
}

export class MbotHardwareDriver {
  private mode: ConnectionMode = 'disconnected';
  private deviceLabel = '';
  private serialPort: WebSerialPort | null = null;
  private serialReader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private bleDevice: WebBluetoothDevice | null = null;
  private bleTxChar: WebBluetoothCharacteristic | null = null;

  private rxBuffer: number[] = [];
  private firmwareResponded = false;
  private manualDisconnect = false;
  private lastMotorRunAt = 0;
  private writeChain: Promise<void> = Promise.resolve();
  private pollTimer: number | null = null;
  private pollStep = 0;

  private onSensorCallback?: (data: SensorSnapshot) => void;
  private onConnectionCallback?: (mode: ConnectionMode, label: string) => void;
  private onBrownoutCallback?: () => void;
  private calibration: MbotCalibration;

  constructor(
    initialCalibration: MbotCalibration,
    onSensor?: (data: SensorSnapshot) => void,
    onConnection?: (mode: ConnectionMode, label: string) => void,
    onBrownout?: () => void
  ) {
    this.calibration = initialCalibration;
    this.onSensorCallback = onSensor;
    this.onConnectionCallback = onConnection;
    this.onBrownoutCallback = onBrownout;
  }

  public setCalibration(next: MbotCalibration): void {
    this.calibration = next;
  }

  public getMode(): ConnectionMode {
    return this.mode;
  }

  public getLabel(): string {
    return this.deviceLabel;
  }

  public static isUsbSupported(): boolean {
    return typeof navigator !== 'undefined' && 'serial' in navigator;
  }

  public static isBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  public async connectUsb(): Promise<void> {
    if (!MbotHardwareDriver.isUsbSupported()) {
      throw new Error('Web Serial is only available in Chrome or on a Chromebook over HTTPS/localhost.');
    }
    await this.disconnect();

    const navSerial = (navigator as unknown as {
      serial: { requestPort: (opts?: object) => Promise<WebSerialPort> };
    }).serial;

    // Show all serial ports so CH340, FTDI, or CP210x mBot cables all appear clearly
    const port = await navSerial.requestPort();
    await port.open({ baudRate: 115200 });

    this.serialPort = port;
    this.rxBuffer = [];
    this.firmwareResponded = false;
    this.setMode('usb', 'USB Cable (booting mBot...)');
    this.startSerialReadLoop();

    // Opening USB serial pulses DTR and resets mCore's Optiboot + startup chime (~2.5s)
    await new Promise((r) => window.setTimeout(r, 2600));
    if (this.mode !== 'usb') return;

    // Ping Online Firmware version (DEV_VERSION = 0)
    await this.enqueuePacket(new Uint8Array([0xff, 0x55, 0x03, IDX_VERSION, ACT_GET, DEV_VERSION]));
    await new Promise((r) => window.setTimeout(r, 400));

    this.setMode(
      'usb',
      this.firmwareResponded
        ? 'USB Cable (Online Firmware OK)'
        : 'USB Cable (Update Online Firmware!)'
    );
    this.startSensorPolling();

    // Friendly hello chime + green blink on real mBot!
    await this.setLeds('both', { r: 60, g: 230, b: 140 });
    await this.playTone(523, 120);
  }

  public async connectBluetooth(acceptAll = false): Promise<void> {
    if (!MbotHardwareDriver.isBluetoothSupported()) {
      throw new Error('Web Bluetooth is not enabled in this browser. On Chromebook, make sure Bluetooth is switched On.');
    }
    await this.disconnect();

    const navBle = (navigator as unknown as {
      bluetooth: { requestDevice: (opts: object) => Promise<WebBluetoothDevice> };
    }).bluetooth;

    const SERVICE_FFE0 = '0000ffe0-0000-1000-8000-00805f9b34fb';
    const SERVICE_FFE1 = '0000ffe1-0000-1000-8000-00805f9b34fb';
    const SERVICE_FFF0 = '0000fff0-0000-1000-8000-00805f9b34fb';
    const SERVICE_NUS = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
    const ALL_UART_SERVICES = [SERVICE_FFE0, SERVICE_FFE1, SERVICE_FFF0, SERVICE_NUS];

    const requestOpts = acceptAll
      ? {
          acceptAllDevices: true,
          optionalServices: ALL_UART_SERVICES,
        }
      : {
          filters: [
            { services: [SERVICE_FFE0] },
            { services: [SERVICE_FFE1] },
            { services: [SERVICE_FFF0] },
            { namePrefix: 'Makeblock' },
            { namePrefix: 'mBot' },
            { namePrefix: 'MBOT' },
            { namePrefix: 'HMSoft' },
            { namePrefix: 'BT05' },
            { namePrefix: 'MLT-BT05' },
          ],
          optionalServices: ALL_UART_SERVICES,
        };

    const device = await navBle.requestDevice(requestOpts);

    if (!device.gatt) {
      throw new Error('Selected Bluetooth device does not support BLE GATT.');
    }

    const server = await device.gatt.connect();
    const discoveredServices: WebBluetoothService[] = [];
    for (const uuid of ALL_UART_SERVICES) {
      try {
        discoveredServices.push(await server.getPrimaryService(uuid));
      } catch {
        // service not present on this device
      }
    }
    if (discoveredServices.length === 0) {
      try {
        discoveredServices.push(...(await server.getPrimaryServices()));
      } catch {
        // ignore
      }
    }
    if (discoveredServices.length === 0) {
      throw new Error(
        'Connected to Bluetooth device, but no Makeblock BLE UART service (FFE0/FFE1/FFF0) was found.'
      );
    }

    let txChar: WebBluetoothCharacteristic | null = null;
    let rxChar: WebBluetoothCharacteristic | null = null;

    for (const service of discoveredServices) {
      let chars: WebBluetoothCharacteristic[] = [];
      try {
        chars = await service.getCharacteristics();
      } catch {
        continue;
      }
      for (const c of chars) {
        const u = c.uuid.toLowerCase();
        if (
          (u.includes('ffe3') || u.includes('fff2') || u.includes('6e400002')) &&
          (c.properties.writeWithoutResponse || c.properties.write)
        ) {
          txChar = c;
        }
        if ((u.includes('ffe2') || u.includes('fff1') || u.includes('6e400003')) && c.properties.notify) {
          rxChar = c;
        }
      }
      // Fallback for single-characteristic HM-10 / FFE1 BLE modules
      for (const c of chars) {
        if (!txChar && (c.properties.writeWithoutResponse || c.properties.write)) {
          txChar = c;
        }
        if (!rxChar && c.properties.notify) {
          rxChar = c;
        }
      }
      if (txChar && rxChar) break;
    }

    if (!txChar) {
      throw new Error('Found mBot Bluetooth service, but no writable UART characteristic.');
    }

    if (rxChar) {
      await rxChar.startNotifications();
      rxChar.addEventListener('characteristicvaluechanged', (ev: Event) => {
        const target = ev.target as unknown as { value?: DataView };
        if (target?.value) {
          const bytes = new Uint8Array(
            target.value.buffer,
            target.value.byteOffset,
            target.value.byteLength
          );
          this.handleIncomingBytes(bytes);
        }
      });
    }

    device.addEventListener('gattserverdisconnected', () => {
      this.cleanupDisconnected();
    });

    this.bleDevice = device;
    this.bleTxChar = txChar;
    this.rxBuffer = [];
    this.firmwareResponded = false;
    this.setMode('bluetooth', device.name || 'mBot Bluetooth');
    this.startSensorPolling();

    await this.enqueuePacket(new Uint8Array([0xff, 0x55, 0x03, IDX_VERSION, ACT_GET, DEV_VERSION]));
    await this.setLeds('both', { r: 124, g: 104, b: 216 });
    await this.playTone(659, 120);
  }

  public async disconnect(): Promise<void> {
    this.manualDisconnect = true;
    this.stopSensorPolling();
    try {
      if (this.mode !== 'disconnected') {
        await this.stopAll();
      }
    } catch {
      // ignore on disconnect
    }

    if (this.serialReader) {
      try {
        await this.serialReader.cancel();
      } catch {
        // ignore
      }
      this.serialReader = null;
    }
    if (this.serialPort) {
      try {
        await this.serialPort.close();
      } catch {
        // ignore
      }
      this.serialPort = null;
    }
    if (this.bleDevice?.gatt?.connected) {
      try {
        this.bleDevice.gatt.disconnect();
      } catch {
        // ignore
      }
    }
    this.cleanupDisconnected();
    this.manualDisconnect = false;
  }

  private cleanupDisconnected(): void {
    const wasConnected = this.mode !== 'disconnected';
    const recentMotorSpike = Date.now() - this.lastMotorRunAt <= 2500;
    this.stopSensorPolling();
    this.bleDevice = null;
    this.bleTxChar = null;
    this.serialPort = null;
    this.serialReader = null;
    this.setMode('disconnected', '');
    if (wasConnected && !this.manualDisconnect && recentMotorSpike) {
      this.onBrownoutCallback?.();
    }
  }

  private setMode(mode: ConnectionMode, label: string): void {
    this.mode = mode;
    this.deviceLabel = label;
    this.onConnectionCallback?.(mode, label);
  }

  private async startSerialReadLoop(): Promise<void> {
    const port = this.serialPort;
    if (!port?.readable) return;
    const reader = port.readable.getReader();
    this.serialReader = reader;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          this.handleIncomingBytes(value);
        }
      }
    } catch {
      // USB unplugged or closed
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
      if (this.mode === 'usb') {
        this.cleanupDisconnected();
      }
    }
  }

  private handleIncomingBytes(chunk: Uint8Array): void {
    for (let i = 0; i < chunk.length; i++) {
      this.rxBuffer.push(chunk[i]);
    }
    if (this.rxBuffer.length > 256) {
      this.rxBuffer = this.rxBuffer.slice(-128);
    }

    // Parse Makeblock frames: [0xFF, 0x55, idx, dataType, ...payload, 0x0D, 0x0A]
    // Note: callOK() sends [0xFF, 0x55, 0x0D, 0x0A]
    while (this.rxBuffer.length >= 4) {
      const headIdx = this.rxBuffer.findIndex(
        (b, i) => b === 0xff && this.rxBuffer[i + 1] === 0x55
      );
      if (headIdx === -1) {
        // Keep trailing 0xFF in case 0x55 arrives next
        const last = this.rxBuffer[this.rxBuffer.length - 1];
        this.rxBuffer = last === 0xff ? [0xff] : [];
        return;
      }
      if (headIdx > 0) {
        this.rxBuffer.splice(0, headIdx);
      }
      if (this.rxBuffer.length < 4) return;

      // Check for callOK: FF 55 0D 0A
      if (this.rxBuffer[2] === 0x0d && this.rxBuffer[3] === 0x0a) {
        this.firmwareResponded = true;
        this.rxBuffer.splice(0, 4);
        continue;
      }

      const idx = this.rxBuffer[2];
      const dataType = this.rxBuffer[3];
      this.firmwareResponded = true;

      if (dataType === 4) {
        // String response (e.g. firmware version): FF 55 idx 04 len ...bytes 0D 0A
        if (this.rxBuffer.length < 5) return;
        const strLen = this.rxBuffer[4];
        if (this.rxBuffer.length < 7 + strLen) return;
        this.rxBuffer.splice(0, 7 + strLen);
        continue;
      }

      if (dataType === 1) {
        // 1-byte value: FF 55 idx 01 val 0D 0A (7 bytes)
        if (this.rxBuffer.length < 7) return;
        const val = this.rxBuffer[4];
        this.rxBuffer.splice(0, 7);
        if (idx === IDX_BUTTON_PUSH) {
          this.onSensorCallback?.({ buttonPressed: val === 1 });
        }
      } else if (dataType === 2) {
        // 4-byte IEEE-754 float: FF 55 idx 02 b0 b1 b2 b3 0D 0A (10 bytes)
        if (this.rxBuffer.length < 10) return;
        const floatBytes = new Uint8Array(this.rxBuffer.slice(4, 8));
        const value = new DataView(floatBytes.buffer).getFloat32(0, true);
        this.rxBuffer.splice(0, 10);

        if (Number.isFinite(value)) {
          if (idx === IDX_ULTRASONIC) {
            const cm = Math.max(2, Math.min(400, Math.round(value * 10) / 10));
            this.onSensorCallback?.({ ultrasonicCm: cm });
          } else if (idx === IDX_LINE) {
            this.onSensorCallback?.({ lineValue: Math.round(value) & 0x03 });
          } else if (idx === IDX_LIGHT) {
            this.onSensorCallback?.({
              lightLevel: Math.max(0, Math.min(1023, Math.round(value))),
            });
          } else if (idx === IDX_LIGHT_RIGHT) {
            this.onSensorCallback?.({
              lightRightLevel: Math.max(0, Math.min(1023, Math.round(value))),
            });
          } else if (idx === IDX_SOUND) {
            this.onSensorCallback?.({
              soundLevel: Math.max(0, Math.min(1023, Math.round(value))),
            });
          }
        }
      } else {
        // Unknown packet type — consume header and resync
        this.rxBuffer.splice(0, 2);
      }
    }
  }

  private enqueuePacket(packet: Uint8Array): Promise<void> {
    if (this.mode === 'disconnected') return Promise.resolve();
    this.writeChain = this.writeChain
      .then(async () => {
        if (this.mode === 'usb' && this.serialPort?.writable) {
          const writer = this.serialPort.writable.getWriter();
          try {
            await writer.write(packet);
          } finally {
            writer.releaseLock();
          }
        } else if (this.mode === 'bluetooth' && this.bleTxChar) {
          // BLE UART MTU is safely 20 bytes; all our packets are <= 12 bytes
          if (
            this.bleTxChar.properties.writeWithoutResponse &&
            this.bleTxChar.writeValueWithoutResponse
          ) {
            await this.bleTxChar.writeValueWithoutResponse(packet);
          } else if (this.bleTxChar.writeValue) {
            await this.bleTxChar.writeValue(packet);
          }
          // Gentle pacing so mBot's BLE-to-UART bridge never drops back-to-back packets
          await new Promise((r) => setTimeout(r, 25));
        }
      })
      .catch(() => {
        // Ignore transient write errors so queue never stalls
      });
    return this.writeChain;
  }

  private startSensorPolling(): void {
    this.stopSensorPolling();
    const intervalMs = this.mode === 'bluetooth' ? 400 : 240;
    this.pollTimer = window.setInterval(() => {
      if (this.mode === 'disconnected') return;
      const cal = this.calibration;
      const activePolls: Array<() => void> = [];
      if (cal.ultrasonicPort >= 1 && cal.ultrasonicPort <= 4) {
        activePolls.push(() => void this.requestSensor(IDX_ULTRASONIC, DEV_ULTRASONIC, cal.ultrasonicPort));
      }
      if (cal.linePort >= 1 && cal.linePort <= 4) {
        activePolls.push(() => void this.requestSensor(IDX_LINE, DEV_LINEFOLLOWER, cal.linePort));
      }
      if (cal.lightPort >= 1) {
        activePolls.push(() => void this.requestSensor(IDX_LIGHT, DEV_LIGHT, cal.lightPort));
      }
      const lightRightPort = cal.lightRightPort ?? 0;
      if (lightRightPort >= 1 && lightRightPort <= 4) {
        activePolls.push(() => void this.requestSensor(IDX_LIGHT_RIGHT, DEV_LIGHT, lightRightPort));
      }
      const soundPort = cal.soundPort ?? 4;
      if (soundPort >= 1 && soundPort <= 4) {
        activePolls.push(() => void this.requestSensor(IDX_SOUND, DEV_SOUND, soundPort));
      }
      if (activePolls.length === 0) return;
      const next = activePolls[this.pollStep++ % activePolls.length];
      next();
    }, intervalMs);
  }

  private stopSensorPolling(): void {
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  public requestSensor(idx: number, device: number, port: number): Promise<void> {
    // ff 55 04 idx 01 device port
    return this.enqueuePacket(new Uint8Array([0xff, 0x55, 0x04, idx, ACT_GET, device, port]));
  }

  public async setMotors(leftLogical: number, rightLogical: number): Promise<void> {
    if (leftLogical !== 0 || rightLogical !== 0) {
      this.lastMotorRunAt = Date.now();
    }
    const cal = this.calibration;
    let l = cal.invertLeft ? -leftLogical : leftLogical;
    let r = cal.invertRight ? -rightLogical : rightLogical;
    if (cal.swapMotors) {
      const tmp = l;
      l = r;
      r = tmp;
    }
    // On physical mCore chassis, M1 (left motor) is mounted mirrored so -speed = forward
    const m1Physical = -l;
    const m2Physical = r;
    const [lLo, lHi] = int16Bytes(m1Physical);
    const [rLo, rHi] = int16Bytes(m2Physical);
    // Send individual Makeblock DEV_MOTOR (0x0A) frames for M1 (Port 9) and M2 (Port 10)
    await this.enqueuePacket(
      new Uint8Array([0xff, 0x55, 0x06, 0x00, ACT_RUN, DEV_MOTOR, PORT_M1, lLo, lHi])
    );
    await this.enqueuePacket(
      new Uint8Array([0xff, 0x55, 0x06, 0x00, ACT_RUN, DEV_MOTOR, PORT_M2, rLo, rHi])
    );
  }

  public async setLeds(side: 'both' | 'left' | 'right', color: RgbColor): Promise<void> {
    // On mCore (PORT_7, SLOT_2), idx 0 = both, idx 2 = left LED, idx 1 = right LED
    const idx = side === 'both' ? 0 : side === 'left' ? 2 : 1;
    await this.enqueuePacket(
      new Uint8Array([
        0xff,
        0x55,
        0x09,
        0x00,
        ACT_RUN,
        DEV_RGBLED,
        0x07,
        0x02,
        idx,
        color.r & 0xff,
        color.g & 0xff,
        color.b & 0xff,
      ])
    );
    // Optional Light & Sound Add-on Me RGB LED module (4 LEDs on Port 1..4)
    const extPort = this.calibration.extLedPort || 0;
    if (extPort >= 1 && extPort <= 4) {
      await this.enqueuePacket(
        new Uint8Array([
          0xff,
          0x55,
          0x09,
          0x00,
          ACT_RUN,
          DEV_RGBLED,
          extPort & 0xff,
          0x02,
          0x00,
          color.r & 0xff,
          color.g & 0xff,
          color.b & 0xff,
        ])
      );
    }
  }

  public playTone(hz: number, durationMs: number): Promise<void> {
    const [hzLo, hzHi] = uint16Bytes(hz);
    const [durLo, durHi] = uint16Bytes(durationMs);
    return this.enqueuePacket(
      new Uint8Array([0xff, 0x55, 0x07, 0x00, ACT_RUN, DEV_TONE, hzLo, hzHi, durLo, durHi])
    );
  }

  public async stopAll(): Promise<void> {
    await this.setMotors(0, 0);
    await this.playTone(0, 0);
  }
}
