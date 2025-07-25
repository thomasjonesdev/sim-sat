import { useMemo } from 'react';
import type { SatelliteData, TLEItem } from '@sim-sat/shared';

export interface SatelliteStatusInfo {
  statusColor: string;
  isHealthy: boolean;
  isActive: boolean;
  batteryLevel: number;
  signalLevel: number;
  hasCriticalIssues: boolean;
}

interface UseSatelliteStatusOptions {
  batteryThreshold?: number;
  signalThreshold?: number;
}

interface UseSatelliteStatusReturn {
  getSatelliteStatus: (tleItem: TLEItem, satelliteData?: SatelliteData) => SatelliteStatusInfo;
  getStatusColor: (tleItem: TLEItem, satelliteData?: SatelliteData) => string;
  isHealthySatellite: (satelliteData?: SatelliteData) => boolean;
}

export const useSatelliteStatus = (
  options: UseSatelliteStatusOptions = {}
): UseSatelliteStatusReturn => {
  const { 
    batteryThreshold = 20, 
    signalThreshold = 50 
  } = options;

  const getSatelliteStatus = useMemo(() => {
    // @ts-expect-error - mock data
    return (tleItem: TLEItem, satelliteData?: SatelliteData): SatelliteStatusInfo => {
      const isActive = satelliteData?.active ?? false;
      const batteryLevel = satelliteData?.telemetry?.power?.battery ?? 100;
      const signalLevel = satelliteData?.telemetry?.communications?.signal ?? 100;
      
      const hasCriticalIssues = batteryLevel < batteryThreshold || signalLevel < signalThreshold;
      const isHealthy = isActive && !hasCriticalIssues;
      
      let statusColor: string;
      if (!isActive) {
        statusColor = 'bg-gray-500';
      } else if (hasCriticalIssues) {
        statusColor = 'bg-red-500';
      } else {
        statusColor = 'bg-primary';
      }

      return {
        statusColor,
        isHealthy,
        isActive,
        batteryLevel,
        signalLevel,
        hasCriticalIssues
      };
    };
  }, [batteryThreshold, signalThreshold]);

  const getStatusColor = useMemo(() => {
    return (tleItem: TLEItem, satelliteData?: SatelliteData): string => {
      return getSatelliteStatus(tleItem, satelliteData).statusColor;
    };
  }, [getSatelliteStatus]);

  const isHealthySatellite = useMemo(() => {
    return (satelliteData?: SatelliteData): boolean => {
      if (!satelliteData?.active) return false;
      
      const batteryLevel = satelliteData.telemetry?.power?.battery ?? 100;
      const signalLevel = satelliteData.telemetry?.communications?.signal ?? 100;
      
      return batteryLevel >= batteryThreshold && signalLevel >= signalThreshold;
    };
  }, [batteryThreshold, signalThreshold]);

  return {
    getSatelliteStatus,
    getStatusColor,
    isHealthySatellite
  };
}; 