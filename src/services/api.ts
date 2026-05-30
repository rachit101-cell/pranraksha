// src/services/api.ts
import axios, { AxiosError, AxiosInstance } from 'axios';
import { CrashEvent, DispatchedResources, Incident, NearbyResource, RiskZone } from '../types';

const BACKEND_URL = 'https://pranraksha-api.railway.app';

const apiClient: AxiosInstance = axios.create({
  baseURL: BACKEND_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request interceptor: attach auth token ───────────────────
apiClient.interceptors.request.use(
  (config) => {
    // In production: attach JWT from SecureStore
    config.headers['X-Device-ID'] = 'demo-device-001';
    return config;
  },
  (error) => Promise.reject(error),
);

// ─── Response interceptor: normalise errors ───────────────────
apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.code === 'ECONNABORTED') {
      console.warn('[API] Request timeout — falling back to offline mode');
    }
    return Promise.reject(error);
  },
);

// ─── Incident APIs ────────────────────────────────────────────
export const incidentAPI = {
  /** Create incident from crash event. Returns incident_id + dispatch options. */
  detect: async (crash: CrashEvent): Promise<{ incidentId: string; recommendations: any }> => {
    try {
      const res = await apiClient.post('/v1/incident/detect', crash);
      return res.data;
    } catch {
      // Offline fallback: return a locally-generated incident
      return {
        incidentId: `INC-${Date.now()}`,
        recommendations: null,
      };
    }
  },

  /** Update triage data on incident */
  updateTriage: async (incidentId: string, payload: any) => {
    return apiClient.post(`/v1/incident/${incidentId}/triage`, payload);
  },

  /** Export incident as iRAD report to RATH */
  exportToIRAD: async (incidentId: string) => {
    return apiClient.post(`/v1/incident/${incidentId}/irad-export`);
  },
};

// ─── Dispatch APIs ────────────────────────────────────────────
export const dispatchAPI = {
  /** Run multi-objective hospital ranker */
  optimise: async (incidentId: string, location: { latitude: number; longitude: number }): Promise<DispatchedResources> => {
    try {
      const res = await apiClient.post('/v1/dispatch/optimise', { incidentId, location });
      return res.data;
    } catch {
      return getMockDispatchedResources(location);
    }
  },

  /** Activate green corridor for ambulance route */
  activateCorridor: async (ambulanceId: string, routePolyline: any[]) => {
    try {
      return apiClient.post('/v1/corridor/activate', { ambulanceId, routePolyline });
    } catch { /* non-critical */ }
  },
};

// ─── Resource APIs ────────────────────────────────────────────
export const resourceAPI = {
  /** Find nearby hospitals, ambulances, police, blood banks */
  nearby: async (lat: number, lng: number, types: string[] = ['hospital', 'ambulance', 'police']): Promise<NearbyResource[]> => {
    try {
      const res = await apiClient.get('/v1/resources/nearby', {
        params: { lat, lng, type: types.join(','), radius: 10000 },
      });
      return res.data;
    } catch {
      return getMockNearbyResources(lat, lng);
    }
  },
};

// ─── Samaritan APIs ───────────────────────────────────────────
export const samaritanAPI = {
  /** Trigger bystander swarm alerts */
  swarm: async (incidentId: string, location: { latitude: number; longitude: number }) => {
    try {
      return apiClient.post('/v1/samaritan/swarm', { incidentId, location });
    } catch { /* non-critical */ }
  },
};

// ─── Prediction APIs ──────────────────────────────────────────
export const predictionAPI = {
  /** Get blackspot risk zones for area */
  blackspots: async (city: string, hour: number): Promise<RiskZone[]> => {
    try {
      const res = await apiClient.get('/v1/predict/blackspots', { params: { city, hour } });
      return res.data;
    } catch {
      return getMockRiskZones();
    }
  },
};

// ─── Mock data (offline fallback) ─────────────────────────────
function getMockDispatchedResources(location: any): DispatchedResources {
  return {
    ambulance: {
      id: 'AMB-TN-204',
      name: 'Apollo Ambulance',
      callsign: 'TN-204',
      phone: '108',
      currentLocation: {
        latitude: location.latitude + 0.01,
        longitude: location.longitude + 0.008,
      },
      etaMinutes: 6,
      status: 'dispatched',
    },
    hospital: {
      id: 'HOSP-001',
      name: 'GH Trauma Centre',
      address: 'Park Town, Chennai',
      location: {
        latitude: location.latitude + 0.02,
        longitude: location.longitude - 0.01,
      },
      distanceKm: 4.2,
      etaMinutes: 9,
      availableBeds: 3,
      specialisations: ['neuro_icu', 'cardiac_icu', 'general_surgery', 'ortho'],
      phone: '044-25305000',
      traumaBayReady: true,
      score: 0.87,
      reasoning: 'Best match: 4.2km, neuro ICU available, 3 trauma beds free',
    },
    policeDispatched: true,
    bloodBankAlerted: {
      id: 'BB-001',
      name: 'Chennai Blood Bank',
      bloodType: 'B+',
      units: 4,
      distanceKm: 3.1,
    },
    samaritanCount: 2,
  };
}

function getMockNearbyResources(lat: number, lng: number): NearbyResource[] {
  return [
    {
      id: 'H1', type: 'hospital', name: 'GH Trauma Centre',
      location: { latitude: lat + 0.02, longitude: lng - 0.01 },
      distanceKm: 2.1, etaMinutes: 5, phone: '044-25305000', available: true,
    },
    {
      id: 'H2', type: 'hospital', name: 'Apollo Hospitals',
      location: { latitude: lat - 0.015, longitude: lng + 0.012 },
      distanceKm: 3.4, etaMinutes: 8, phone: '044-28293333', available: true,
    },
    {
      id: 'P1', type: 'police', name: 'Guindy Police Station',
      location: { latitude: lat + 0.005, longitude: lng + 0.006 },
      distanceKm: 0.9, etaMinutes: 3, phone: '100', available: true,
    },
  ];
}

function getMockRiskZones(): RiskZone[] {
  return [
    { id: 'rz1', location: { latitude: 13.0067, longitude: 80.2206 }, riskScore: 0.82, label: 'NH-48 Flyover' },
    { id: 'rz2', location: { latitude: 13.0350, longitude: 80.2100 }, riskScore: 0.65, label: 'Anna Salai Junction' },
    { id: 'rz3', location: { latitude: 12.9900, longitude: 80.2450 }, riskScore: 0.48, label: 'OMR Sholinganallur' },
    { id: 'rz4', location: { latitude: 13.0700, longitude: 80.2700 }, riskScore: 0.71, label: 'Koyambedu Bus Terminus' },
  ];
}

export default apiClient;
