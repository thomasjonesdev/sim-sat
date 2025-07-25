import { useMemo } from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';

export interface ProcessedSatelliteListItem {
  name: string;
  data: SatelliteData;
  altitude: string;
  altitudeKm: number;
  isSelected: boolean;
  isVisible: boolean;
  colorIndicator: string;
}

interface UseSatelliteListDataOptions {
  sortBy?: 'name' | 'altitude' | 'visibility';
  sortOrder?: 'asc' | 'desc';
  filterVisible?: boolean;
}

interface UseSatelliteListDataReturn {
  processedSatellites: ProcessedSatelliteListItem[];
  selectedSatelliteData: ProcessedSatelliteListItem | null;
  visibleCount: number;
  totalCount: number;
  formatAltitude: (altitudeNormalized: number) => string;
}

export const useSatelliteListData = (
  satellites: Map<string, SatelliteData>,
  selectedSatellite: string | null,
  options: UseSatelliteListDataOptions = {}
): UseSatelliteListDataReturn => {
  const {
    sortBy = 'name',
    sortOrder = 'asc',
    filterVisible = false
  } = options;

  const formatAltitude = useMemo(() => {
    return (altitudeNormalized: number): string => {
      const altitudeKm = altitudeNormalized * EARTH_RADIUS_KM;
      return `${altitudeKm.toFixed(0)}km`;
    };
  }, []);

  const processedSatellites = useMemo((): ProcessedSatelliteListItem[] => {
    // Filter out satellites without names and convert to array
    let filtered = Array.from(satellites.values())
      .filter(sat => sat && sat.name && sat.name.trim() !== '');

    // Filter by visibility if requested
    if (filterVisible) {
      filtered = filtered.filter(sat => sat.visible !== false);
    }

    // Process and enrich the data
    const processed = filtered.map((satellite): ProcessedSatelliteListItem => {
      const altitudeNormalized = satellite.position?.alt ?? 0;
      const altitudeKm = altitudeNormalized * EARTH_RADIUS_KM;
      
      return {
        name: satellite.name,
        data: satellite,
        altitude: formatAltitude(altitudeNormalized),
        altitudeKm,
        isSelected: satellite.name === selectedSatellite,
        isVisible: satellite.visible !== false,
        colorIndicator: satellite.color || '#ff4757'
      };
    });

    // Sort the processed items
    const sorted = [...processed].sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'altitude':
          comparison = a.altitudeKm - b.altitudeKm;
          break;
        case 'visibility':
          comparison = Number(b.isVisible) - Number(a.isVisible); // Visible first
          break;
        default:
          comparison = 0;
      }
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    return sorted;
  }, [satellites, selectedSatellite, filterVisible, sortBy, sortOrder, formatAltitude]);

  const selectedSatelliteData = useMemo(() => {
    return processedSatellites.find(item => item.isSelected) || null;
  }, [processedSatellites]);

  const visibleCount = useMemo(() => {
    return processedSatellites.filter(item => item.isVisible).length;
  }, [processedSatellites]);

  const totalCount = useMemo(() => {
    return processedSatellites.length;
  }, [processedSatellites.length]);

  return {
    processedSatellites,
    selectedSatelliteData,
    visibleCount,
    totalCount,
    formatAltitude
  };
}; 