import { useMemo } from 'react';
import type { SatelliteData } from '@sim-sat/shared';
import { EARTH_RADIUS_KM } from '@sim-sat/shared';

export interface ProcessedOrbitalData {
  orbitalParameters: {
    inclination: string;
    eccentricity: string;
    period: string;
    meanMotion: string;
    perigee: string;
    apogee: string;
    semiMajorAxis: string;
    rightAscension: string;
  } | null;
  anomalyAngles: {
    trueAnomaly: string;
    eccentricAnomaly: string;
    meanAnomaly: string;
  } | null;
  currentPosition: {
    latitude: string;
    longitude: string;
    altitude: string;
    velocity: string;
  } | null;
}

interface UseOrbitalDataOptions {
  altitudeUnit?: 'km' | 'm';
  velocityUnit?: 'km/h' | 'm/s' | 'km/s';
  precision?: {
    inclination?: number;
    eccentricity?: number;
    angles?: number;
    position?: number;
    altitude?: number;
    velocity?: number;
  };
}

const defaultPrecision = {
  inclination: 4,
  eccentricity: 6,
  angles: 4,
  position: 4,
  altitude: 1,
  velocity: 2
};

export const useOrbitalData = (
  satellite: SatelliteData | null,
  options: UseOrbitalDataOptions = {}
): ProcessedOrbitalData => {
  const {
    altitudeUnit = 'km',
    velocityUnit = 'km/h',
    precision = {}
  } = options;

  const finalPrecision = { ...defaultPrecision, ...precision };

  return useMemo(() => {
    const safeFixed = (value: number | undefined | null, digits: number): string => {
      return (value ?? 0).toFixed(digits);
    };

    const formatTime = (minutes: number): string => {
      const hours = Math.floor(minutes / 60);
      const mins = Math.floor(minutes % 60);
      const secs = Math.floor((minutes % 1) * 60);
      if (hours > 0) {
        return `${hours}h ${mins}m ${secs}s`;
      } else {
        return `${mins}m ${secs}s`;
      }
    };

    const formatVelocity = (velocityMs: number | undefined): string => {
      if (!velocityMs) return '0';
      
      switch (velocityUnit) {
        case 'km/h':
          return safeFixed(velocityMs * 3.6, finalPrecision.velocity);
        case 'km/s':
          return safeFixed(velocityMs / 1000, finalPrecision.velocity);
        case 'm/s':
        default:
          return safeFixed(velocityMs, finalPrecision.velocity);
      }
    };

    const formatAltitude = (altitudeRatio: number | undefined): string => {
      if (!altitudeRatio) return '0';
      
      switch (altitudeUnit) {
        case 'km':
          return safeFixed(altitudeRatio * EARTH_RADIUS_KM, finalPrecision.altitude);
        case 'm':
          return safeFixed(altitudeRatio * EARTH_RADIUS_KM * 1000, finalPrecision.altitude);
        default:
          return safeFixed(altitudeRatio * EARTH_RADIUS_KM, finalPrecision.altitude);
      }
    };

    if (!satellite) {
      return {
        orbitalParameters: null,
        anomalyAngles: null,
        currentPosition: null
      };
    }

    // Process orbital parameters
    const orbitalParameters = satellite.orbitalParameters ? {
      inclination: safeFixed(satellite.orbitalParameters.inclination, finalPrecision.inclination),
      eccentricity: safeFixed(satellite.orbitalParameters.eccentricity, finalPrecision.eccentricity),
      period: formatTime(satellite.orbitalParameters.period),
      meanMotion: safeFixed(satellite.orbitalParameters.meanMotion, finalPrecision.angles),
      perigee: safeFixed(satellite.orbitalParameters.perigee, finalPrecision.altitude),
      apogee: safeFixed(satellite.orbitalParameters.apogee, finalPrecision.altitude),
      semiMajorAxis: safeFixed(satellite.orbitalParameters.semiMajorAxis, finalPrecision.altitude),
      rightAscension: safeFixed(satellite.orbitalParameters.rightAscension, finalPrecision.angles)
    } : null;

    // Process anomaly angles
    const anomalyAngles = satellite.orbitalParameters ? {
      trueAnomaly: safeFixed(satellite.orbitalParameters.trueAnomaly, finalPrecision.angles),
      eccentricAnomaly: safeFixed(satellite.orbitalParameters.eccentricAnomaly, finalPrecision.angles),
      meanAnomaly: safeFixed(satellite.orbitalParameters.meanAnomalyCurrent, finalPrecision.angles)
    } : null;

    // Process current position
    const currentPosition = {
      latitude: safeFixed(satellite.position?.lat, finalPrecision.position),
      longitude: safeFixed(satellite.position?.lng, finalPrecision.position),
      altitude: formatAltitude(satellite.position?.alt),
      velocity: formatVelocity(satellite.velocity?.magnitude)
    };

    return {
      orbitalParameters,
      anomalyAngles,
      currentPosition
    };
  }, [satellite, altitudeUnit, velocityUnit, finalPrecision]);
}; 