// src/types/index.ts

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface SensorFrame {
  ax: number;   // accelerometer x
  ay: number;   // accelerometer y
  az: number;   // accelerometer z
  gx: number;   // gyroscope x
  gy: number;   // gyroscope y
  gz: number;   // gyroscope z
  speed: number; // km/h from GPS
  timestamp: number;
}

export interface CrashEvent {
  id: string;
  detectedAt: number;          // unix ms
  location: LatLng;
  address: string;
  severityScore: number;       // 1.0 – 5.0
  deltaV: number;              // km/h change
  airbagDeployed: boolean;
  wearableHR?: number;
  wearableSpO2?: number;
  injuryProbabilities: InjuryProbabilities;
  crashVector: SensorFrame;
}

export interface InjuryProbabilities {
  head: number;
  chest: number;
  abdominal: number;
  limb: number;
}

export type IncidentStatus =
  | 'detecting'
  | 'confirming'    // 30s cancel window
  | 'confirmed'
  | 'dispatching'
  | 'dispatched'
  | 'enroute'
  | 'arrived'
  | 'resolved';

export interface Incident {
  id: string;
  crash: CrashEvent;
  status: IncidentStatus;
  dispatchedResources?: DispatchedResources;
  triageMist?: MISTReport;
  createdAt: number;
  updatedAt: number;
}

export interface DispatchedResources {
  ambulance?: AmbulanceResource;
  hospital?: HospitalResource;
  policeDispatched: boolean;
  bloodBankAlerted?: BloodBankResource;
  samaritanCount: number;
}

export interface AmbulanceResource {
  id: string;
  name: string;
  callsign: string;
  phone: string;
  currentLocation: LatLng;
  etaMinutes: number;
  status: 'dispatched' | 'enroute' | 'onscene';
}

export interface HospitalResource {
  id: string;
  name: string;
  address: string;
  location: LatLng;
  distanceKm: number;
  etaMinutes: number;
  availableBeds: number;
  specialisations: string[];
  phone: string;
  traumaBayReady: boolean;
  score: number;
  reasoning: string;
}

export interface BloodBankResource {
  id: string;
  name: string;
  bloodType: string;
  units: number;
  distanceKm: number;
}

export interface MISTReport {
  mechanism: string;
  injuriesSuspected: string[];
  signs: {
    hr?: number;
    spo2?: number;
    consciousness: 'alert' | 'verbal' | 'pain' | 'unresponsive';
  };
  treatmentGiven: string;
  severity: number;
  generatedAt: number;
}

export interface TriageMessage {
  id: string;
  role: 'ai' | 'user';
  content: string;
  timestamp: number;
  language?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  bloodType: BloodType;
  emergencyContacts: EmergencyContact[];
  medicalConditions: string[];
  samaritanLevel: SamaritanLevel;
  certifiedFirstAider: boolean;
}

export type BloodType = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

export type SamaritanLevel = 0 | 1 | 2 | 3;

export interface SamaritanAlert {
  incidentId: string;
  distanceMeters: number;
  address: string;
  severityScore: number;
  ambulanceEtaMinutes: number;
  injuryTypes: string[];
  firstAidInstructions: string;
}

export interface RiskZone {
  id: string;
  location: LatLng;
  riskScore: number; // 0–1
  label: string;
}

export interface NearbyResource {
  id: string;
  type: 'hospital' | 'ambulance' | 'police' | 'blood_bank';
  name: string;
  location: LatLng;
  distanceKm: number;
  etaMinutes: number;
  phone?: string;
  available: boolean;
}

// Navigation types
export type RootStackParamList = {
  LoginSelection:    undefined;
  MainTabs:          undefined;
  HospitalApp:       undefined;
  CrashAlert:        { incidentId: string };
  TriageAI:          { incidentId: string };
  AmbulanceTracking: { incidentId: string };
  Samaritan:         { alert: SamaritanAlert };
  FirstAidAR:        { injuryType: string };
};

export type MainTabParamList = {
  Home: undefined;
  Monitor: undefined;
  Profile: undefined;
};
