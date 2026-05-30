// src/store/useAppStore.ts
import { create } from 'zustand';
import {
  Incident,
  IncidentStatus,
  UserProfile,
  BloodType,
  SamaritanAlert,
  RiskZone,
  TriageMessage,
  DispatchedResources,
  MISTReport,
} from '../types';

interface AppState {
  // ─── Crash & Incident ───────────────────────────────────────
  isMonitoring: boolean;
  currentIncident: Incident | null;
  activeAlert: SamaritanAlert | null;
  incidentHistory: Incident[];

  // ─── Triage ─────────────────────────────────────────────────
  triageMessages: TriageMessage[];
  isTriageActive: boolean;
  triageLanguage: string;

  // ─── Monitoring State ────────────────────────────────────────
  currentSpeed: number;
  currentRiskLevel: 'low' | 'moderate' | 'high';
  nearbyRiskZones: RiskZone[];
  nearestTraumaKm: number | null;
  nearestTraumaName: string | null;
  nearbySamaritanCount: number;
  wearableConnected: boolean;
  wearableHR: number | null;
  wearableSpO2: number | null;

  // ─── User ────────────────────────────────────────────────────
  userProfile: UserProfile;

  // ─── Actions ─────────────────────────────────────────────────
  setMonitoring: (v: boolean) => void;
  setCurrentIncident: (incident: Incident | null) => void;
  updateIncidentStatus: (status: IncidentStatus) => void;
  updateDispatchedResources: (resources: DispatchedResources) => void;
  setActiveAlert: (alert: SamaritanAlert | null) => void;

  addTriageMessage: (msg: TriageMessage) => void;
  clearTriageMessages: () => void;
  setTriageActive: (v: boolean) => void;
  setTriageMist: (mist: MISTReport) => void;

  updateMonitoringData: (data: Partial<{
    currentSpeed: number;
    currentRiskLevel: 'low' | 'moderate' | 'high';
    nearbyRiskZones: RiskZone[];
    nearestTraumaKm: number;
    nearestTraumaName: string;
    nearbySamaritanCount: number;
  }>) => void;

  updateWearable: (hr: number | null, spo2: number | null, connected: boolean) => void;
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  resetIncident: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  id: 'user-001',
  name: 'Rahul Sharma',
  phone: '+91 98765 43210',
  bloodType: 'B+' as BloodType,
  emergencyContacts: [
    { id: 'ec-1', name: 'Priya Sharma', phone: '+91 7275126648', relation: 'Spouse' },
    { id: 'ec-2', name: 'Dr. Arjun Kumar', phone: '+91 98765 22222', relation: 'Family Doctor' },
  ],
  medicalConditions: [],
  samaritanLevel: 2,
  certifiedFirstAider: true,
};

export const useAppStore = create<AppState>((set) => ({
  // Initial state
  isMonitoring: true,
  currentIncident: null,
  activeAlert: null,
  incidentHistory: [],

  triageMessages: [],
  isTriageActive: false,
  triageLanguage: 'en',

  currentSpeed: 0,
  currentRiskLevel: 'low',
  nearbyRiskZones: [],
  nearestTraumaKm: 2.1,
  nearestTraumaName: 'GH Trauma Centre',
  nearbySamaritanCount: 3,
  wearableConnected: true,
  wearableHR: 78,
  wearableSpO2: 98,

  userProfile: DEFAULT_PROFILE,

  // Actions
  setMonitoring: (v) => set({ isMonitoring: v }),

  setCurrentIncident: (incident) => set({ currentIncident: incident }),

  updateIncidentStatus: (status) =>
    set((state) => ({
      currentIncident: state.currentIncident
        ? { ...state.currentIncident, status, updatedAt: Date.now() }
        : null,
    })),

  updateDispatchedResources: (resources) =>
    set((state) => ({
      currentIncident: state.currentIncident
        ? { ...state.currentIncident, dispatchedResources: resources }
        : null,
    })),

  setActiveAlert: (alert) => set({ activeAlert: alert }),

  addTriageMessage: (msg) =>
    set((state) => ({ triageMessages: [...state.triageMessages, msg] })),

  clearTriageMessages: () => set({ triageMessages: [] }),

  setTriageActive: (v) => set({ isTriageActive: v }),

  setTriageMist: (mist) =>
    set((state) => ({
      currentIncident: state.currentIncident
        ? { ...state.currentIncident, triageMist: mist }
        : null,
    })),

  updateMonitoringData: (data) => set((state) => ({ ...state, ...data })),

  updateWearable: (hr, spo2, connected) =>
    set({ wearableHR: hr, wearableSpO2: spo2, wearableConnected: connected }),

  updateUserProfile: (profile) =>
    set((state) => ({ userProfile: { ...state.userProfile, ...profile } })),

  resetIncident: () =>
    set({
      currentIncident: null,
      triageMessages: [],
      isTriageActive: false,
    }),
}));
