/**
 * useGlobeData — Processes satellite and orbital path data for rendering.
 * 
 * Memoizes the transformation of raw satellite data into the format
 * needed by the Cesium entity hooks. This keeps data processing separate
 * from the rendering layer.
 */

import { useMemo } from 'react';
import type { SatelliteData, OrbitalPath } from '@sim-sat/shared';

export interface ProcessedSatellite {
  name: string;
  lat: number;
  lng: number;
  alt: number;
  color: string;
  active: boolean;
  isSelected: boolean;
}

export interface ProcessedPath {
  name: string;
  coords: Array<{
    lat: number;
    lng: number;
    alt: number;
  }>;
  color: string;
}

interface UseGlobeDataReturn {
  satelliteObjects: ProcessedSatellite[];
  pathData: ProcessedPath[];
}

export const useGlobeData = (
  satellites: SatelliteData[],
  orbitalPaths: OrbitalPath[],
  selectedSatellite: SatelliteData | null,
  showPaths: boolean
): UseGlobeDataReturn => {
  // Memoize satellite objects to prevent unnecessary re-renders
  const satelliteObjects = useMemo<ProcessedSatellite[]>(() => {
    return satellites
      .filter(sat =>
        sat &&
        sat.position &&
        sat.position.lat !== undefined &&
        sat.position.lng !== undefined &&
        sat.visible !== false // Only filter out satellites explicitly marked as not visible
      )
      .map(sat => ({
        name: sat.name,
        lat: sat.position.lat,
        lng: sat.position.lng,
        alt: sat.position.alt || 0,
        color: sat.color,
        active: sat.active,
        isSelected: !!(selectedSatellite && sat.name === selectedSatellite.name),
      }));
  }, [satellites, selectedSatellite]);

  // Transform orbital paths from backend
  const pathData = useMemo<ProcessedPath[]>(() => {
    if (!showPaths) return [];

    return orbitalPaths
      .filter(path => {
        // Filter out paths for satellites that have valid coordinates
        if (!path || !path.coords || !Array.isArray(path.coords) || path.coords.length <= 10) {
          return false;
        }

        // Filter out paths for satellites that are explicitly hidden
        const satellite = satellites.find(sat => sat.name === path.name);
        return satellite?.visible !== false;
      })
      .map(path => ({
        name: path.name,
        coords: path.coords.map(coord => ({
          lat: coord[0],
          lng: coord[1],
          alt: coord[2], // In globe radius units — converted to meters in entity hooks
        })),
        color: path.color || '#ffffff',
      }));
  }, [orbitalPaths, showPaths, satellites]);

  return {
    satelliteObjects,
    pathData,
  };
};
