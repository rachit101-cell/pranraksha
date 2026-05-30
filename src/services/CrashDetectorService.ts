// src/services/CrashDetectorService.ts  (SDK 54 / expo-sensors ~14 compatible)
import { Accelerometer, Gyroscope } from 'expo-sensors';

import * as Location from 'expo-location';
import { WearableService } from './WearableService';
import { SensorFrame, CrashEvent } from '../types';

const WINDOW_SIZE       = 50;   // ~1 second at 50Hz
const CRASH_G_THRESHOLD = 3.8;  // minimum resultant g-force to consider crash
const POTHOLE_G_MAX     = 2.2;  // below this = pothole / bump
const SPEED_DROP_THRESH = 5;    // km/h — near-zero after impact confirms crash
const SAMPLE_INTERVAL   = 20;   // ms → 50 Hz

type CrashCallback   = (event: CrashEvent) => void;
type PotholeCallback = (magnitude: number) => void;

class CrashDetectorServiceClass {
  private sensorBuffer: SensorFrame[]  = [];
  private accelSub: any = null;
  private gyroSub:  any = null;
  private locationSub: any = null;

  private currentGyro  = { x: 0, y: 0, z: 0 };
  private currentSpeed = 0;
  private isRunning    = false;
  private lastCrashAt  = 0;
  private readonly DEBOUNCE_MS = 5000;

  private onCrashCallbacks:   CrashCallback[]   = [];
  private onPotholeCallbacks: PotholeCallback[]  = [];

  // ─── Start ────────────────────────────────────────────────────
  async start(): Promise<boolean> {
    if (this.isRunning) return true;

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('[CrashDetector] Location permission denied');
        return false;
      }

      Accelerometer.setUpdateInterval(SAMPLE_INTERVAL);
      Gyroscope.setUpdateInterval(SAMPLE_INTERVAL);

      // SDK 54: addListener returns a Subscription object — same as before
      this.gyroSub = Gyroscope.addListener((g) => {
        this.currentGyro = g;
      });

      this.accelSub = Accelerometer.addListener((accel) => {
        const frame: SensorFrame = {
          ax: accel.x, ay: accel.y, az: accel.z,
          gx: this.currentGyro.x,
          gy: this.currentGyro.y,
          gz: this.currentGyro.z,
          speed:     this.currentSpeed,
          timestamp: Date.now(),
        };

        this.sensorBuffer.push(frame);
        // Keep only the last 3 windows (150 frames)
        if (this.sensorBuffer.length > WINDOW_SIZE * 3) {
          this.sensorBuffer.splice(0, this.sensorBuffer.length - WINDOW_SIZE * 3);
        }
        this.analyseFrame(frame);
      });

      // GPS speed monitoring
      this.locationSub = await Location.watchPositionAsync(
        {
          accuracy:         Location.Accuracy.High,
          timeInterval:     1000,
          distanceInterval: 0,
        },
        (loc) => {
          // speed from GPS is in m/s — convert to km/h
          this.currentSpeed = ((loc.coords.speed ?? 0) * 3.6);
        },
      );

      this.isRunning = true;
      console.log('[CrashDetector] Started at 50 Hz');
      return true;
    } catch (err) {
      console.error('[CrashDetector] start() error:', err);
      return false;
    }
  }

  // ─── Stop ─────────────────────────────────────────────────────
  stop() {
    this.accelSub?.remove();
    this.gyroSub?.remove();
    this.locationSub?.remove();
    this.accelSub    = null;
    this.gyroSub     = null;
    this.locationSub = null;
    this.sensorBuffer = [];
    this.isRunning    = false;
    console.log('[CrashDetector] Stopped');
  }

  onCrash(cb: CrashCallback)     { this.onCrashCallbacks.push(cb); }
  onPothole(cb: PotholeCallback)  { this.onPotholeCallbacks.push(cb); }
  removeAllListeners() {
    this.onCrashCallbacks   = [];
    this.onPotholeCallbacks = [];
  }

  // ─── Frame analysis ───────────────────────────────────────────
  private analyseFrame(frame: SensorFrame) {
    const mag = this.magnitude(frame.ax, frame.ay, frame.az);
    if (mag < POTHOLE_G_MAX) return;

    if (mag < CRASH_G_THRESHOLD) {
      this.onPotholeCallbacks.forEach((cb) => cb(mag));
      return;
    }

    // Potential crash — debounce
    const now = Date.now();
    if (now - this.lastCrashAt < this.DEBOUNCE_MS) return;

    // Verify with speed drop after 2 seconds
    setTimeout(() => this.confirmCrash(frame, mag), 2000);
  }

  private async confirmCrash(triggerFrame: SensorFrame, peakMag: number) {
    // Factor 2: vehicle speed is now near zero
    const speedDropped = this.currentSpeed <= SPEED_DROP_THRESH;

    // Factor 3: sustained high-G in recent window (rules out single bump)
    const recentMags      = this.sensorBuffer.slice(-25).map(
      (f) => this.magnitude(f.ax, f.ay, f.az),
    );
    const sustainedHighG  = recentMags.filter((m) => m > 2.0).length >= 5;

    if (!speedDropped && !sustainedHighG) return;

    this.lastCrashAt = Date.now();

    // Get precise location + reverse geocode
    let location = { latitude: 13.0067, longitude: 80.2206 };
    let address  = 'Crash location being determined...';
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      location  = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      const geo = await Location.reverseGeocodeAsync(location);
      if (geo[0]) {
        address = [geo[0].street, geo[0].district, geo[0].city]
          .filter(Boolean)
          .join(', ');
      }
    } catch {
      // Use default
    }

    const deltaV  = Math.round(peakMag * 9.2); // rough km/h estimate from peak G
    const event: CrashEvent = {
      id:            `EVT-${Date.now()}`,
      detectedAt:    Date.now(),
      location,
      address,
      severityScore: this.computeSeverity(peakMag, deltaV),
      deltaV,
      airbagDeployed: peakMag > 5.5,
      injuryProbabilities: this.computeInjuryProbs(peakMag, triggerFrame),
      crashVector:   triggerFrame,
    };

    console.log('[CrashDetector] Crash confirmed — severity:', event.severityScore);
    this.onCrashCallbacks.forEach((cb) => cb(event));
  }

  // ─── Demo simulator ───────────────────────────────────────────
  simulateCrash() {
    const vitals = WearableService.getCurrentVitals();
    const mockFrame: SensorFrame = {
      ax: 4.2, ay: -1.8, az: 3.1,
      gx: 2.1, gy: 0.4,  gz: -1.2,
      speed: 0, timestamp: Date.now(),
    };
    const event: CrashEvent = {
      id:            `EVT-DEMO-${Date.now()}`,
      detectedAt:    Date.now(),
      location:      { latitude: 13.0067, longitude: 80.2206 },
      address:       'NH-48 Guindy Flyover, Chennai',
      severityScore: 3.8,
      deltaV:        42,
      airbagDeployed: false,
      wearableHR:   vitals.hr,
      wearableSpO2: vitals.spo2,
      injuryProbabilities: { head: 0.34, chest: 0.67, abdominal: 0.18, limb: 0.55 },
      crashVector:   mockFrame,
    };
    this.lastCrashAt = Date.now();
    this.onCrashCallbacks.forEach((cb) => cb(event));
  }

  // ─── Helpers ──────────────────────────────────────────────────
  private magnitude(ax: number, ay: number, az: number): number {
    return Math.sqrt(ax * ax + ay * ay + az * az);
  }

  private computeSeverity(peakG: number, deltaV: number): number {
    const gScore = Math.min(peakG / 8, 1);
    const vScore = Math.min(deltaV / 80, 1);
    return Math.min(parseFloat(((gScore * 0.6 + vScore * 0.4) * 5).toFixed(1)), 5.0);
  }

  private computeInjuryProbs(peakG: number, f: SensorFrame) {
    const base = Math.min(peakG / 10, 0.95);
    const rot  = Math.sqrt(f.gx ** 2 + f.gy ** 2 + f.gz ** 2);
    return {
      head:      parseFloat(Math.min(base * (0.6 + rot  * 0.05), 0.95).toFixed(2)),
      chest:     parseFloat(Math.min(base * (0.7 + Math.abs(f.az) * 0.04), 0.95).toFixed(2)),
      abdominal: parseFloat(Math.min(base * 0.40, 0.80).toFixed(2)),
      limb:      parseFloat(Math.min(base * (0.5 + Math.abs(f.ax) * 0.04), 0.90).toFixed(2)),
    };
  }

  getCurrentSpeed(): number { return this.currentSpeed; }
  isActive(): boolean       { return this.isRunning; }
}

export const CrashDetectorService = new CrashDetectorServiceClass();
