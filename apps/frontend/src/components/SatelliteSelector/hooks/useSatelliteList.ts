import { useMemo } from 'react';
import type { SatelliteData, TLEItem } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';

export interface ProcessedSatelliteItem {
  tleItem: TLEItem;
  satelliteData?: SatelliteData;
  altitude: string;
  isSelected: boolean;
  isVisible: boolean;
  displayName: string;
}

interface UseSatelliteListOptions {
  sortBy?: 'name' | 'altitude' | 'status';
  sortOrder?: 'asc' | 'desc';
  showInactive?: boolean;
}

interface UseSatelliteListReturn {
  processedSatellites: ProcessedSatelliteItem[];
  selectedSatellite: ProcessedSatelliteItem | null;
  activeSatelliteCount: number;
  visibleSatelliteCount: number;
  formatAltitude: (satelliteData?: SatelliteData, tleItem?: TLEItem) => string;
}

export const useSatelliteList = (
  tleItems: TLEItem[],
  satellites: Map<string, SatelliteData>,
  selectedSatelliteName: string | null,
  options: UseSatelliteListOptions = {}
): UseSatelliteListReturn => {
  const {
    sortBy = 'name',
    sortOrder = 'asc',
    showInactive = true
  } = options;

  const formatAltitude = useMemo(() => {
    return (satelliteData?: SatelliteData, tleItem?: TLEItem): string => {
      if (satelliteData?.position?.alt !== undefined) {
        const altitudeKm = satelliteData.position.alt * EARTH_RADIUS_KM;
        return `${altitudeKm.toFixed(0)}km`;
      }
      return tleItem?.category || 'N/A';
    };
  }, []);

  const processedSatellites = useMemo((): ProcessedSatelliteItem[] => {
    let filtered = tleItems;
    
    // Filter inactive satellites if needed
    if (!showInactive) {
      filtered = tleItems.filter(tleItem => {
        const satelliteData = satellites.get(tleItem.name);
        return satelliteData?.active !== false;
      });
    }

    // Process and map to enriched items
    const processed = filtered.map((tleItem): ProcessedSatelliteItem => {
      const satelliteData = satellites.get(tleItem.name);
      return {
        tleItem,
        satelliteData,
        altitude: formatAltitude(satelliteData, tleItem),
        isSelected: tleItem.name === selectedSatelliteName,
        isVisible: satelliteData?.visible !== false,
        displayName: tleItem.name
      };
    });

    // Sort the processed items
    const sorted = [...processed].sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = a.displayName.localeCompare(b.displayName);
          break;
        case 'altitude':
          const altA = a.satelliteData?.position?.alt ?? 0;
          const altB = b.satelliteData?.position?.alt ?? 0;
          comparison = altA - altB;
          break;
        case 'status':
          const activeA = a.satelliteData?.active ? 1 : 0;
          const activeB = b.satelliteData?.active ? 1 : 0;
          comparison = activeA - activeB; // Inactive first in asc order, gets reversed for desc
          break;
        default:
          comparison = 0;
      }
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    return sorted;
  }, [tleItems, satellites, selectedSatelliteName, showInactive, sortBy, sortOrder, formatAltitude]);

  const selectedSatellite = useMemo(() => {
    return processedSatellites.find(item => item.isSelected) || null;
  }, [processedSatellites]);

  const activeSatelliteCount = useMemo(() => {
    return processedSatellites.filter(item => item.satelliteData?.active !== false).length;
  }, [processedSatellites]);

  const visibleSatelliteCount = useMemo(() => {
    return processedSatellites.filter(item => item.isVisible).length;
  }, [processedSatellites]);

  return {
    processedSatellites,
    selectedSatellite,
    activeSatelliteCount,
    visibleSatelliteCount,
    formatAltitude
  };
}; 