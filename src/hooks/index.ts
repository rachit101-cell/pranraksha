// src/hooks/index.ts

import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigation }   from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { CrashDetectorService }       from '../services/CrashDetectorService';
import { dispatchAPI, samaritanAPI }  from '../services/api';
import { NotificationService }        from '../services/NotificationService';
import { useAppStore }                from '../store/useAppStore';
import { CrashEvent, Incident, RootStackParamList, AmbulanceResource } from '../types';

// ─── useCrashDetection ────────────────────────────────────────
/**
 * Starts the crash detector and wires callbacks to the global store.
 * Use this in the root component or HomeScreen.
 */
export function useCrashDetection() {
  const store      = useAppStore();
  const hasStarted = useRef(false);

  const handleCrash = useCallback(async (crash: CrashEvent) => {
    const incident: Incident = {
      id:        `INC-${Date.now()}`,
      crash,
      status:    'confirming',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    store.setCurrentIncident(incident);
    await NotificationService.notifyCrashDetected(crash);
  }, []);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    CrashDetectorService.start();
    CrashDetectorService.onCrash(handleCrash);
    return () => {
      CrashDetectorService.removeAllListeners();
    };
  }, []);

  return { simulateCrash: () => CrashDetectorService.simulateCrash() };
}

// ─── useAmbulanceTracking ─────────────────────────────────────
/**
 * Simulates live ambulance position updates toward crash location.
 * In production: replaced by WebSocket from backend.
 */
export function useAmbulanceTracking(ambulance: AmbulanceResource | undefined, target: { latitude: number; longitude: number } | undefined) {
  const [position, setPosition] = useState(ambulance?.currentLocation);
  const [etaSecs,  setEtaSecs]  = useState((ambulance?.etaMinutes ?? 6) * 60);

  useEffect(() => {
    if (!ambulance || !target) return;
    setPosition(ambulance.currentLocation);

    // Simulate movement toward crash
    const move = setInterval(() => {
      setPosition((prev) => {
        if (!prev) return prev;
        const dlat = (target.latitude  - prev.latitude)  * 0.06;
        const dlng = (target.longitude - prev.longitude) * 0.06;
        if (Math.abs(dlat) < 0.00001 && Math.abs(dlng) < 0.00001) return prev;
        return { latitude: prev.latitude + dlat, longitude: prev.longitude + dlng };
      });
    }, 2500);

    // Count down ETA
    const countdown = setInterval(() => setEtaSecs((p) => Math.max(0, p - 1)), 1000);

    return () => { clearInterval(move); clearInterval(countdown); };
  }, [ambulance?.id]);

  return { position, etaSecs };
}

// ─── useCountdown ─────────────────────────────────────────────
export function useCountdown(initialSeconds: number, onComplete?: () => void) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const cbRef = useRef(onComplete);
  cbRef.current = onComplete;

  useEffect(() => {
    if (seconds <= 0) { cbRef.current?.(); return; }
    const t = setTimeout(() => setSeconds((p) => p - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const reset = () => setSeconds(initialSeconds);
  const stop  = () => setSeconds(0);

  return { seconds, reset, stop };
}

// ─── useRiskLevel ────────────────────────────────────────────
export function useRiskLevel(speed: number, nearBlackspot: boolean) {
  if (nearBlackspot && speed > 40) return 'high';
  if (nearBlackspot || speed > 70) return 'moderate';
  return 'low';
}
