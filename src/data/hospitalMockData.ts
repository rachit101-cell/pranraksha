// src/data/hospitalMockData.ts
export interface HospitalCase {
  id:              string;
  patientId:       string;
  location:        string;
  severity:        number;
  etaMinutes:      number;
  hr:              number;
  spo2:            number;
  bloodGroup:      string;
  injuries:        string[];
  ambulanceStatus: 'dispatched' | 'enroute' | 'arriving' | 'arrived';
  ambulanceName:   string;
  ambulanceLoc:    { latitude: number; longitude: number };
  crashLoc:        { latitude: number; longitude: number };
  deltaV:          number;
  airbagDeployed:  boolean;
  detectedAt:      number;
  mist: {
    mechanism:  string;
    injuries:   string[];
    signs:      { hr: number; spo2: number; consciousness: string };
    treatment:  string;
    severity:   number;
  } | null;
  prep: {
    traumaBayReady:      boolean;
    icuReserved:         boolean;
    bloodArranged:       boolean;
    emergencyTeamAlerted:boolean;
    surgeonAssigned:     boolean;
  };
}

export const MOCK_CASES: HospitalCase[] = [
  {
    id:              'CASE-001',
    patientId:       'PT-7823',
    location:        'NH-48 Guindy Flyover, Chennai',
    severity:        4.2,
    etaMinutes:      4,
    hr:              142,
    spo2:            94,
    bloodGroup:      'B+',
    injuries:        ['Chest trauma', 'Head injury', 'Possible rib fracture'],
    ambulanceStatus: 'enroute',
    ambulanceName:   'Apollo AMB TN-204',
    ambulanceLoc:    { latitude: 13.0167, longitude: 80.2280 },
    crashLoc:        { latitude: 13.0067, longitude: 80.2206 },
    deltaV:          48,
    airbagDeployed:  true,
    detectedAt:      Date.now() - 180000,
    mist: {
      mechanism:  'High-speed frontal collision at ~48 km/h on NH-48',
      injuries:   ['Suspected chest trauma', 'Head injury', 'Possible rib fracture'],
      signs:      { hr: 142, spo2: 94, consciousness: 'verbal' },
      treatment:  'Bystander applying pressure to head wound',
      severity:   4.2,
    },
    prep: {
      traumaBayReady:       true,
      icuReserved:          false,
      bloodArranged:        true,
      emergencyTeamAlerted: true,
      surgeonAssigned:      false,
    },
  },
  {
    id:              'CASE-002',
    patientId:       'PT-7824',
    location:        'Anna Salai, near Gemini Flyover',
    severity:        2.8,
    etaMinutes:      8,
    hr:              98,
    spo2:            97,
    bloodGroup:      'O+',
    injuries:        ['Limb injury', 'Lacerations'],
    ambulanceStatus: 'dispatched',
    ambulanceName:   'GVK AMB TN-118',
    ambulanceLoc:    { latitude: 13.0550, longitude: 80.2600 },
    crashLoc:        { latitude: 13.0450, longitude: 80.2500 },
    deltaV:          28,
    airbagDeployed:  false,
    detectedAt:      Date.now() - 60000,
    mist:            null,
    prep: {
      traumaBayReady:       false,
      icuReserved:          false,
      bloodArranged:        false,
      emergencyTeamAlerted: true,
      surgeonAssigned:      false,
    },
  },
  {
    id:              'CASE-003',
    patientId:       'PT-7825',
    location:        'OMR Road, Sholinganallur',
    severity:        4.8,
    etaMinutes:      2,
    hr:              158,
    spo2:            91,
    bloodGroup:      'A+',
    injuries:        ['Critical chest trauma', 'Internal bleeding suspected', 'Spinal precaution'],
    ambulanceStatus: 'arriving',
    ambulanceName:   'Apollo AMB TN-099',
    ambulanceLoc:    { latitude: 12.9020, longitude: 80.2280 },
    crashLoc:        { latitude: 12.9000, longitude: 80.2260 },
    deltaV:          65,
    airbagDeployed:  true,
    detectedAt:      Date.now() - 480000,
    mist: {
      mechanism:  'High-speed side-impact collision — vehicle rolled over',
      injuries:   ['Critical chest trauma', 'Internal bleeding suspected', 'Spinal precaution required'],
      signs:      { hr: 158, spo2: 91, consciousness: 'pain' },
      treatment:  'Oxygen via mask applied by bystander samaritan',
      severity:   4.8,
    },
    prep: {
      traumaBayReady:       true,
      icuReserved:          true,
      bloodArranged:        true,
      emergencyTeamAlerted: true,
      surgeonAssigned:      true,
    },
  },
];

export const HOSPITAL_RESOURCES = {
  traumaBeds:       { available: 3, total: 8 },
  icu:              { occupied: 7, total: 12 },
  activeAmbulances: 4,
  blood: [
    { type: 'A+',  units: 6 },
    { type: 'B+',  units: 4 },
    { type: 'O+',  units: 8 },
    { type: 'AB+', units: 2 },
    { type: 'O-',  units: 3 },
  ],
  surgeons:    { available: 2, total: 4 },
  nurses:      { onDuty: 12, total: 18 },
};

export const HOSPITAL_INFO = {
  name:    'GH Trauma Centre',
  address: 'Park Town, Chennai — 600003',
  code:    'GH-TRM-001',
  type:    'Level 1 Trauma Centre',
};
