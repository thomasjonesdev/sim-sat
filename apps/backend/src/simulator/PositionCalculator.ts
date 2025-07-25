import { 
  SatellitePosition, 
  Velocity, 
  SimulationConfig, 
  EARTH_RADIUS_KM 
} from '@sim-sat/shared';
import { 
  getLatLngObj, 
  getSatelliteInfo,
  getInclination,
  getRightAscension,
  getEccentricity,
  getPerigee,
  getMeanAnomaly,
  getMeanMotion,
  getEpochTimestamp
} from 'tle.js';
import { TLEItem } from './TLEManager.js';

/**
 * PositionCalculator - Pure functions for satellite position and orbital calculations
 * 
 * This module provides stateless functions for:
 * - Computing satellite positions using SGP4 propagation via tle.js
 * - Calculating dynamic orbital paths centered on current time
 * - Computing orbital parameters and Keplerian elements
 * - Managing orbital path resolution and time coverage
 * - Converting between coordinate systems
 * 
 * Key Concepts:
 * - SGP4: Simplified General Perturbations model for satellite orbit propagation
 * - TLE: Two-Line Element sets containing orbital parameters
 * - Keplerian Elements: Classical orbital elements
 * - Orbital Path: Series of position points showing satellite trajectory
 * 
 * All functions are pure - same inputs always produce same outputs with no side effects.
 */

export interface OrbitalParameters {
  // TLE Data
  tle: string;
  epoch: number;
  
  // Keplerian Elements (degrees/dimensionless)
  inclination: number;
  rightAscension: number;
  eccentricity: number;
  argumentOfPerigee: number;
  meanAnomaly: number;
  meanMotion: number; // revolutions per day
  
  // Computed Parameters (km/minutes)
  semiMajorAxis: number;
  period: number;
  apogee: number;
  perigee: number;
  
  // Current Anomaly Angles (degrees)
  trueAnomaly: number;
  eccentricAnomaly: number;
  meanAnomalyCurrent: number;
}

export interface SunPosition {
  lat: number;
  lng: number;
  declination: number;
  rightAscension: number;
}

/**
 * Calculate satellite position at a specific time using TLE data
 * Uses tle.js which implements SGP4 propagation model
 */
export function calculatePositionAtTime(tle: string, timestamp: number): [number, number, number] | null {
  try {
    const position = getLatLngObj(tle, timestamp);
    
    if (position && typeof position.lat === 'number' && typeof position.lng === 'number') {
      // Get satellite info for altitude
      const satInfo = getSatelliteInfo(tle, timestamp, 0, 0, 0);
      const altitude = satInfo.height / EARTH_RADIUS_KM; // Convert to globe radius units
      
      return [position.lat, position.lng, altitude];
    }
  } catch (error) {
    // Silently handle errors for individual points
  }
  
  return null;
}

/**
 * Update satellite position and velocity for current simulation time
 */
export function updateSatellitePosition(tleItem: TLEItem, time: Date): {
  position: SatellitePosition;
  velocity: Velocity;
} | null {
  try {
    const timestampMs = time.getTime();
    
    // Get position using tle.js
    const position = getLatLngObj(tleItem.tle, timestampMs);
    
    if (position && typeof position.lat === 'number' && typeof position.lng === 'number') {
      // Get additional satellite info for altitude and velocity
      const satInfo = getSatelliteInfo(
        tleItem.tle,
        timestampMs,
        0, // observer lat (not relevant for this calculation)
        0, // observer lng
        0  // observer elevation
      );

      const satellitePosition: SatellitePosition = {
        lat: position.lat,
        lng: position.lng,
        alt: satInfo.height / EARTH_RADIUS_KM // Convert to globe radius units
      };

      // Calculate orbital velocity using proper orbital mechanics
      // Orbital velocity = sqrt(GM / r) where r is distance from Earth center
      const earthRadius = EARTH_RADIUS_KM; // km
      const altitude = satInfo.height; // km above surface
      const orbitRadius = earthRadius + altitude; // km from Earth center
      const earthGM = 398600.4418; // km³/s² (Earth's gravitational parameter)
      
      // Calculate orbital velocity magnitude in km/s
      const velocity_kmps = Math.sqrt(earthGM / orbitRadius);
      
      // Convert to m/s for the UI (UI expects m/s and divides by 1000 to display km/s)
      const velocity_ms = velocity_kmps * 1000;
      
      // Use a more accurate velocity calculation with proper orbital direction
      // For satellites in orbit, velocity is primarily tangential to the orbit
      const satelliteVelocity: Velocity = {
        x: velocity_ms * Math.cos((position.lng + 90) * Math.PI / 180), // Eastward component
        y: velocity_ms * Math.sin((position.lng + 90) * Math.PI / 180), // Northward component  
        z: velocity_ms * Math.sin(position.lat * Math.PI / 180) * 0.1, // Simplified vertical component
        magnitude: velocity_ms // Return in m/s for UI compatibility
      };
      
      return {
        position: satellitePosition,
        velocity: satelliteVelocity
      };
    } else {
      console.error(`Invalid position calculation for ${tleItem.name}:`, position);
      return null;
    }
  } catch (error) {
    console.error(`Error updating position for ${tleItem.name}:`, error);
    return null;
  }
}

/**
 * Calculate dynamic orbital path centered on current simulation time
 * 
 * The path shows the satellite's trajectory over multiple orbits,
 * with points both behind and ahead of the current position.
 * 
 * Algorithm:
 * 1. Calculate orbital period from TLE data
 * 2. Determine total time coverage (period × number of orbits)
 * 3. Calculate time step based on resolution setting
 * 4. Generate points centered around current time
 */
export function calculateDynamicOrbitalPath(
  satelliteName: string, 
  tle: string, 
  currentTime: Date, 
  config: SimulationConfig
): [number, number, number][] {
  const path: [number, number, number][] = [];
  
  try {
    // Get orbital parameters to calculate proper time coverage
    const orbitalParams = getOrbitalParameters(satelliteName, tle, currentTime);
    if (!orbitalParams) {
      console.error(`No orbital parameters found for ${satelliteName}`);
      return path;
    }
    
    // Calculate total time to cover based on number of orbits
    const totalMinutes = orbitalParams.period * config.orbitalPathOrbits;
    const timeStepMinutes = config.orbitalPathResolution;
    
    // Calculate how many points we need
    const totalPoints = Math.ceil(totalMinutes / timeStepMinutes);
    
    // Center the path around current position
    const pointsBehind = Math.floor(totalPoints / 2);
    const pointsAhead = totalPoints - pointsBehind - 1; // -1 for current position
    
    console.log(`Calculating orbital path for ${satelliteName}: ${config.orbitalPathOrbits} orbit(s), ${orbitalParams.period.toFixed(1)} min period, ${totalMinutes.toFixed(1)} min total, ${totalPoints} points`);
    
    const currentTimestamp = currentTime.getTime();
    
    // Calculate points behind current position
    for (let i = pointsBehind; i > 0; i--) {
      const timeOffset = -i * timeStepMinutes * 60 * 1000; // negative for past
      const timestamp = currentTimestamp + timeOffset;
      
      const position = calculatePositionAtTime(tle, timestamp);
      if (position) {
        path.push(position);
      }
    }
    
    // Add current position
    const currentPosition = calculatePositionAtTime(tle, currentTimestamp);
    if (currentPosition) {
      path.push(currentPosition);
    }
    
    // Calculate points ahead of current position
    for (let i = 1; i <= pointsAhead; i++) {
      const timeOffset = i * timeStepMinutes * 60 * 1000; // positive for future
      const timestamp = currentTimestamp + timeOffset;
      
      const position = calculatePositionAtTime(tle, timestamp);
      if (position) {
        path.push(position);
      }
    }
    
    console.log(`Calculated dynamic orbital path for ${satelliteName}: ${path.length} points (${pointsBehind} behind, 1 current, ${pointsAhead} ahead) - ${totalMinutes.toFixed(1)} minute window`);
    
  } catch (error) {
    console.error(`Error calculating dynamic orbital path for ${satelliteName}:`, error);
  }
  
  return path;
}

/**
 * Calculate Sun position for realistic lighting and solar panel simulation
 * Uses simplified solar position algorithm
 * 
 * Algorithm:
 * 1. Convert date to Julian day number
 * 2. Calculate mean longitude and anomaly of the Sun
 * 3. Apply perturbations for ecliptic longitude
 * 4. Convert to equatorial coordinates (RA/Dec)
 * 5. Calculate geographical position on Earth
 */
export function calculateSunPosition(date: Date): SunPosition {
  // Convert to Julian day number
  const jd = dateToJulianDay(date);
  
  // Days since J2000.0 epoch
  const n = jd - 2451545.0;
  
  // Mean longitude of the Sun (degrees)
  const L = (280.460 + 0.9856474 * n) % 360;
  
  // Mean anomaly of the Sun (degrees)
  const g = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
  
  // Ecliptic longitude of the Sun (degrees) - with perturbations
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * Math.PI / 180;
  
  // Ecliptic obliquity (degrees) - varies slowly over time
  const epsilon = (23.439 - 0.0000004 * n) * Math.PI / 180;
  
  // Right ascension (radians)
  const alpha = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda));
  
  // Declination (radians)
  const delta = Math.asin(Math.sin(epsilon) * Math.sin(lambda));
  
  // Greenwich Mean Sidereal Time (hours)
  const gmst = (6.697375 + 0.0657098242 * n + date.getUTCHours() + 
                date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600) % 24;
  
  // Sun's hour angle
  const H = (gmst * 15 * Math.PI / 180) - alpha;
  
  // Sun's geographical longitude (degrees)
  const lng = (-H * 180 / Math.PI) % 360;
  const sunLng = lng > 180 ? lng - 360 : lng < -180 ? lng + 360 : lng;
  
  // Sun's geographical latitude (degrees) - same as declination
  const sunLat = delta * 180 / Math.PI;
  
  return {
    lat: sunLat,
    lng: sunLng,
    declination: delta * 180 / Math.PI,
    rightAscension: alpha * 180 / Math.PI
  };
}

/**
 * Convert Gregorian date to Julian day number
 * Used for astronomical calculations
 */
function dateToJulianDay(date: Date): number {
  const a = Math.floor((14 - (date.getUTCMonth() + 1)) / 12);
  const y = date.getUTCFullYear() + 4800 - a;
  const m = (date.getUTCMonth() + 1) + 12 * a - 3;
  
  return date.getUTCDate() + Math.floor((153 * m + 2) / 5) + 365 * y + 
         Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045 +
         (date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600) / 24;
}

/**
 * Comprehensive orbital parameters calculation using tle.js
 * 
 * Computes both the classical Keplerian elements and derived parameters
 * like apogee, perigee, period, and current anomaly angles.
 * 
 * Key Orbital Elements:
 * - Inclination: Angle between orbital plane and equator
 * - Right Ascension: Longitude of ascending node
 * - Eccentricity: Shape of orbit (0 = circular, 1 = parabolic)
 * - Argument of Perigee: Orientation of ellipse in orbital plane
 * - Mean Anomaly: Position of satellite in orbit
 * - Mean Motion: Average angular velocity
 */
export function getOrbitalParameters(satelliteName: string, tle: string, currentTime?: Date): OrbitalParameters | null {
  try {
    // Basic Keplerian Elements from TLE using tle.js
    const inclination = getInclination(tle);
    const rightAscension = getRightAscension(tle);
    const eccentricity = getEccentricity(tle);
    const argumentOfPerigee = getPerigee(tle); // Argument of perigee
    const meanAnomalyAtEpoch = getMeanAnomaly(tle);
    const meanMotion = getMeanMotion(tle); // revolutions per day
    const epoch = getEpochTimestamp(tle);
    
    // Calculate derived orbital parameters
    const mu = 398600.4418; // Earth's gravitational parameter (km³/s²)
    const meanMotionRadPerSec = (meanMotion * 2 * Math.PI) / 86400; // rad/s
    const semiMajorAxis = Math.pow(mu / (meanMotionRadPerSec * meanMotionRadPerSec), 1/3); // km
    const period = (2 * Math.PI) / meanMotionRadPerSec / 60; // minutes
    
    // Calculate apogee and perigee altitudes
    const apogee = semiMajorAxis * (1 + eccentricity) - EARTH_RADIUS_KM; // km above Earth
    const perigee = semiMajorAxis * (1 - eccentricity) - EARTH_RADIUS_KM; // km above Earth
    
    // Calculate current anomaly angles if time is provided
    let trueAnomaly = 0;
    let eccentricAnomaly = 0;
    let meanAnomalyCurrent = meanAnomalyAtEpoch;
    
    if (currentTime) {
      const timeFromEpoch = (currentTime.getTime() - epoch) / 1000; // seconds
      const meanMotionChange = meanMotionRadPerSec * timeFromEpoch; // radians
      meanAnomalyCurrent = (meanAnomalyAtEpoch * Math.PI / 180 + meanMotionChange) % (2 * Math.PI);
      
      // Solve Kepler's equation for eccentric anomaly (iterative method)
      // E - e*sin(E) = M
      eccentricAnomaly = meanAnomalyCurrent; // Initial guess
      for (let i = 0; i < 10; i++) {
        const nextE = meanAnomalyCurrent + eccentricity * Math.sin(eccentricAnomaly);
        if (Math.abs(nextE - eccentricAnomaly) < 1e-12) break;
        eccentricAnomaly = nextE;
      }
      
      // Calculate true anomaly from eccentric anomaly
      trueAnomaly = 2 * Math.atan2(
        Math.sqrt(1 + eccentricity) * Math.sin(eccentricAnomaly / 2),
        Math.sqrt(1 - eccentricity) * Math.cos(eccentricAnomaly / 2)
      );
      
      // Convert to degrees
      meanAnomalyCurrent = meanAnomalyCurrent * 180 / Math.PI;
      eccentricAnomaly = eccentricAnomaly * 180 / Math.PI;
      trueAnomaly = trueAnomaly * 180 / Math.PI;
    }

    return {
      // TLE Data
      tle: tle,
      epoch: epoch,
      
      // Keplerian Elements
      inclination: inclination, // degrees
      rightAscension: rightAscension, // degrees
      eccentricity: eccentricity, // dimensionless
      argumentOfPerigee: argumentOfPerigee, // degrees
      meanAnomaly: meanAnomalyAtEpoch, // degrees at epoch
      meanMotion: meanMotion, // revolutions per day
      
      // Computed Parameters
      semiMajorAxis: semiMajorAxis, // km
      period: period, // minutes
      apogee: apogee, // km (highest point)
      perigee: perigee, // km (lowest point)
      
      // Current Anomaly Angles (if time provided)
      trueAnomaly: trueAnomaly, // degrees
      eccentricAnomaly: eccentricAnomaly, // degrees  
      meanAnomalyCurrent: meanAnomalyCurrent // degrees (updated from current time)
    };
  } catch (error) {
    console.error(`Error getting orbital parameters for ${satelliteName}:`, error);
    return null;
  }
}

/**
 * Check if satellite is in sunlight based on position and sun position
 * Used for solar panel power generation simulation
 */
export function isInSunlight(satellitePosition: SatellitePosition, sunPosition: SunPosition): boolean {
  // Simplified calculation - assumes Earth's shadow is cylindrical
  // In reality, Earth's shadow has penumbra and umbra regions
  
  const satLat = satellitePosition.lat * Math.PI / 180;
  const satLng = satellitePosition.lng * Math.PI / 180;
  const sunLat = sunPosition.lat * Math.PI / 180;
  const sunLng = sunPosition.lng * Math.PI / 180;
  
  // Calculate angle between satellite and sun as seen from Earth center
  const cosAngle = Math.sin(satLat) * Math.sin(sunLat) + 
                  Math.cos(satLat) * Math.cos(sunLat) * Math.cos(satLng - sunLng);
  
  const angle = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
  
  // If angle > 90 degrees, satellite is on night side
  return angle < Math.PI / 2;
}

/**
 * Calculate orbital velocity at current position
 * Uses vis-viva equation: v² = μ(2/r - 1/a)
 */
export function calculateOrbitalVelocity(
  distance: number, // km from Earth center
  semiMajorAxis: number // km
): number {
  const mu = 398600.4418; // Earth's gravitational parameter (km³/s²)
  const velocitySquared = mu * (2 / distance - 1 / semiMajorAxis);
  return Math.sqrt(velocitySquared); // km/s
}

/**
 * Calculate ground track - the path of the satellite's subsatellite point
 * This is different from the orbital path as it accounts for Earth's rotation
 */
export function calculateGroundTrack(
  tle: string,
  startTime: Date,
  durationMinutes: number,
  stepMinutes: number = 1
): Array<{lat: number; lng: number; timestamp: number}> {
  const groundTrack: Array<{lat: number; lng: number; timestamp: number}> = [];
  const steps = Math.ceil(durationMinutes / stepMinutes);
  
  for (let i = 0; i <= steps; i++) {
    const timestamp = startTime.getTime() + i * stepMinutes * 60 * 1000;
    const position = calculatePositionAtTime(tle, timestamp);
    
    if (position) {
      groundTrack.push({
        lat: position[0],
        lng: position[1],
        timestamp
      });
    }
  }
  
  return groundTrack;
} 