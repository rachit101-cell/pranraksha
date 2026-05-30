// src/services/WearableService.ts
// Simulates realistic Fitbit Charge 6 data for hackathon demo
// Replace startMonitoring() with real BLE/Fitbit SDK in production

export interface WearableVitals {
  hr:        number;   // beats per minute
  spo2:      number;   // oxygen saturation %
  steps:     number;   // steps today
  battery:   number;   // device battery %
  temp:      number;   // skin temp °C
  connected: boolean;
  lastSync:  number;   // timestamp
  deviceName: string;
}

export type WearableState = 'resting' | 'driving' | 'crash' | 'post_crash';

type VitalsCallback = (vitals: WearableVitals) => void;

class WearableServiceClass {
  private interval:    any = null;
  private state:       WearableState = 'resting';
  private callbacks:   VitalsCallback[] = [];
  private crashTimer:  any = null;

  // Current simulated values
  private current: WearableVitals = {
    hr:         72,
    spo2:       98,
    steps:      4823,
    battery:    78,
    temp:       36.4,
    connected:  true,
    lastSync:   Date.now(),
    deviceName: 'Fitbit Charge 6',
  };

  // ─── Target ranges per state ────────────────────────────────
  private ranges: Record<WearableState, { hr: [number, number]; spo2: [number, number]; temp: [number, number] }> = {
    resting:    { hr: [65, 78],   spo2: [97, 99], temp: [36.2, 36.6] },
    driving:    { hr: [72, 88],   spo2: [97, 98], temp: [36.3, 36.7] },
    crash:      { hr: [130, 158], spo2: [93, 96], temp: [36.8, 37.2] },
    post_crash: { hr: [105, 130], spo2: [94, 97], temp: [36.6, 37.0] },
  };

  // ─── Start simulation ───────────────────────────────────────
  start() {
    if (this.interval) return;
    this.interval = setInterval(() => this.tick(), 2000); // update every 2s
    console.log('[Wearable] Fitbit simulation started');
  }

  stop() {
    clearInterval(this.interval);
    clearInterval(this.crashTimer);
    this.interval  = null;
    this.callbacks = [];
  }

  // ─── State transitions ──────────────────────────────────────
  setDriving() {
    this.state = 'driving';
    console.log('[Wearable] State → driving');
  }

  setResting() {
    this.state = 'resting';
    console.log('[Wearable] State → resting');
  }

  onCrashDetected() {
    this.state = 'crash';
    console.log('[Wearable] State → CRASH — HR spiking');

    // Transition to post_crash after 30 seconds
    this.crashTimer = setTimeout(() => {
      this.state = 'post_crash';
      console.log('[Wearable] State → post_crash — vitals stabilising');

      // Gradually return to resting after 3 minutes
      setTimeout(() => {
        this.state = 'resting';
      }, 180000);
    }, 30000);
  }

  // ─── Tick — update vitals ───────────────────────────────────
  private tick() {
    const range = this.ranges[this.state];

    // Drift HR smoothly toward target range midpoint
    const hrMid  = (range.hr[0]   + range.hr[1])   / 2;
    const spo2Mid = (range.spo2[0] + range.spo2[1]) / 2;
    const tempMid = (range.temp[0] + range.temp[1]) / 2;

    this.current.hr   = this.drift(this.current.hr,   hrMid,   3, range.hr[0],   range.hr[1]);
    this.current.spo2 = this.drift(this.current.spo2, spo2Mid, 1, range.spo2[0], range.spo2[1]);
    this.current.temp = parseFloat(
      this.drift(this.current.temp, tempMid, 0.1, range.temp[0], range.temp[1]).toFixed(1),
    );

    // Steps increment during driving/resting (not crash)
    if (this.state !== 'crash') {
      this.current.steps += Math.floor(Math.random() * 3);
    }

    this.current.lastSync = Date.now();

    // Notify all subscribers
    this.callbacks.forEach((cb) => cb({ ...this.current }));
  }

  // ─── Smooth drift function ───────────────────────────────────
  private drift(
    current: number,
    target:  number,
    step:    number,
    min:     number,
    max:     number,
  ): number {
    const noise  = (Math.random() - 0.5) * step * 0.5;
    const toward = current < target ? step : -step;
    const next   = current + toward * 0.3 + noise;
    return Math.round(Math.max(min, Math.min(max, next)));
  }

  // ─── Subscribe / unsubscribe ─────────────────────────────────
  subscribe(cb: VitalsCallback) {
    this.callbacks.push(cb);
    cb({ ...this.current }); // send current value immediately
  }

  unsubscribe(cb: VitalsCallback) {
    this.callbacks = this.callbacks.filter((c) => c !== cb);
  }

  // ─── Getters ─────────────────────────────────────────────────
  getCurrentVitals(): WearableVitals { return { ...this.current }; }
  getState(): WearableState          { return this.state; }
  isConnected(): boolean             { return this.current.connected; }
}

export const WearableService = new WearableServiceClass();