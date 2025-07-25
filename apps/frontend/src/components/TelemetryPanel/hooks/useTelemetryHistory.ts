import { useState, useEffect, useRef } from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';

export interface TelemetryHistory {
  timestamp: number;
  battery: number;
  solar: number;
  voltage: number;
  coreTemp: number;
  solarTemp: number;
  batteryTemp: number;
  signal: number;
  dataRate: number;
  packetLoss: number;
  roll: number;
  pitch: number;
  yaw: number;
  altitude: number;
  velocity: number;
}

interface UseTelemetryHistoryOptions {
  maxPoints?: number;
  throttleMs?: number;
  significanceThresholds?: {
    battery: number;
    solar: number;
    voltage: number;
    coreTemp: number;
    signal: number;
    altitude: number;
  };
}

interface UseTelemetryHistoryReturn {
  history: TelemetryHistory[];
  isRecording: boolean;
  toggleRecording: () => void;
  clearHistory: () => void;
  getDataArray: (key: keyof TelemetryHistory) => number[];
  getCurrentValue: (key: keyof TelemetryHistory) => number;
}

export const useTelemetryHistory = (
  satellite: SatelliteData | null,
  options: UseTelemetryHistoryOptions = {}
): UseTelemetryHistoryReturn => {
  const {
    maxPoints = 100,
    throttleMs = 10,
    significanceThresholds = {
      battery: 0.1,
      solar: 1,
      voltage: 0.1,
      coreTemp: 0.1,
      signal: 1,
      altitude: 1
    }
  } = options;

  const [history, setHistory] = useState<TelemetryHistory[]>([]);
  const [isRecording, setIsRecording] = useState(true);
  const historyRef = useRef<TelemetryHistory[]>([]);

  // Update history when satellite data changes
  useEffect(() => {
    if (!satellite || !isRecording) return;

    // Throttle updates to prevent excessive re-renders
    const lastUpdate = historyRef.current[historyRef.current.length - 1];
    const currentTime = Date.now();
    
    if (lastUpdate && currentTime - lastUpdate.timestamp < throttleMs) {
      return;
    }

    const newDataPoint: TelemetryHistory = {
      timestamp: currentTime,
      battery: satellite.telemetry?.power?.battery ?? 0,
      solar: satellite.telemetry?.power?.solar ?? 0,
      voltage: satellite.telemetry?.power?.voltage ?? 0,
      coreTemp: satellite.telemetry?.thermal?.core ?? 0,
      solarTemp: satellite.telemetry?.thermal?.solar ?? 0,
      batteryTemp: satellite.telemetry?.thermal?.battery ?? 0,
      signal: satellite.telemetry?.communications?.signal ?? 0,
      dataRate: satellite.telemetry?.communications?.dataRate ?? 0,
      packetLoss: satellite.telemetry?.communications?.packetLoss ?? 0,
      roll: satellite.telemetry?.attitude?.roll ?? 0,
      pitch: satellite.telemetry?.attitude?.pitch ?? 0,
      yaw: satellite.telemetry?.attitude?.yaw ?? 0,
      altitude: (satellite.position?.alt ?? 0) * EARTH_RADIUS_KM,
      velocity: satellite.velocity?.magnitude ?? 0
    };

    // Only update if the data has actually changed significantly
    if (lastUpdate) {
      const hasSignificantChange = 
        Math.abs(newDataPoint.battery - lastUpdate.battery) > significanceThresholds.battery ||
        Math.abs(newDataPoint.solar - lastUpdate.solar) > significanceThresholds.solar ||
        Math.abs(newDataPoint.voltage - lastUpdate.voltage) > significanceThresholds.voltage ||
        Math.abs(newDataPoint.coreTemp - lastUpdate.coreTemp) > significanceThresholds.coreTemp ||
        Math.abs(newDataPoint.signal - lastUpdate.signal) > significanceThresholds.signal ||
        Math.abs(newDataPoint.altitude - lastUpdate.altitude) > significanceThresholds.altitude;
      
      if (!hasSignificantChange) {
        return;
      }
    }

    setHistory(prev => {
      const newHistory = [...prev, newDataPoint];
      if (newHistory.length > maxPoints) {
        newHistory.shift();
      }
      historyRef.current = newHistory;
      return newHistory;
    });
  }, [
    satellite?.name, 
    satellite?.telemetry, 
    satellite?.position, 
    satellite?.velocity, 
    isRecording, 
    maxPoints, 
    throttleMs,
    significanceThresholds
  ]);

  const toggleRecording = () => {
    setIsRecording(!isRecording);
  };

  const clearHistory = () => {
    setHistory([]);
    historyRef.current = [];
  };

  const getDataArray = (key: keyof TelemetryHistory): number[] => {
    return history.map(h => h[key] as number);
  };

  const getCurrentValue = (key: keyof TelemetryHistory): number => {
    const data = getDataArray(key);
    return data[data.length - 1] ?? 0;
  };

  return {
    history,
    isRecording,
    toggleRecording,
    clearHistory,
    getDataArray,
    getCurrentValue
  };
}; 