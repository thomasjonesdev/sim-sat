import { renderHook } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { SatelliteData } from '@sim-sat/shared';
import { useOrbitalData } from '../hooks/useOrbitalData';
import { useSystemFailures } from '../hooks/useSystemFailures';

const createMockSatellite = (overrides?: Partial<SatelliteData>): SatelliteData => ({
  name: 'Test Satellite',
  satrec: {},
  color: '#ff0000',
  position: { lat: 45.123456, lng: -122.987654, alt: 0.067 },
  velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 },
  // @ts-expect-error - mock data
  orbitalParameters: {
    inclination: 51.6461,
    eccentricity: 0.0003,
    period: 92.68,
    meanMotion: 15.54,
    perigee: 408.1,
    apogee: 418.2,
    semiMajorAxis: 6784.1,
    rightAscension: 125.2364,
    trueAnomaly: 45.1234,
    eccentricAnomaly: 44.9876,
    meanAnomalyCurrent: 45.0000
  },
  active: true,
  visible: true,
  id: 'test',
  category: 'test',
  ...overrides
});

describe('OrbitalDataPanel Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useOrbitalData', () => {
    it('processes orbital data correctly with default options', () => {
      const mockSatellite = createMockSatellite();
      const { result } = renderHook(() => useOrbitalData(mockSatellite));

      expect(result.current.orbitalParameters).toEqual({
        inclination: '51.6461',
        eccentricity: '0.000300',
        period: '1h 32m 40s',
        meanMotion: '15.5400',
        perigee: '408.1',
        apogee: '418.2',
        semiMajorAxis: '6784.1',
        rightAscension: '125.2364'
      });

      expect(result.current.anomalyAngles).toEqual({
        trueAnomaly: '45.1234',
        eccentricAnomaly: '44.9876',
        meanAnomaly: '45.0000'
      });

      expect(result.current.currentPosition).toEqual({
        latitude: '45.1235',
        longitude: '-122.9877',
        altitude: '426.9',  // 0.067 * 6371 = 426.853 ≈ 426.9 with precision 1
        velocity: '27000.00'
      });
    });

    it('returns null values when satellite is null', () => {
      const { result } = renderHook(() => useOrbitalData(null));

      expect(result.current.orbitalParameters).toBeNull();
      expect(result.current.anomalyAngles).toBeNull();
      expect(result.current.currentPosition).toBeNull();
    });

    it('returns null orbital data when orbitalParameters is missing', () => {
      const mockSatellite = createMockSatellite({
        orbitalParameters: undefined as any
      });
      const { result } = renderHook(() => useOrbitalData(mockSatellite));

      expect(result.current.orbitalParameters).toBeNull();
      expect(result.current.anomalyAngles).toBeNull();
      expect(result.current.currentPosition).not.toBeNull();
    });

    it('handles custom precision options', () => {
      const mockSatellite = createMockSatellite();
      const { result } = renderHook(() => useOrbitalData(mockSatellite, {
        precision: {
          inclination: 2,
          eccentricity: 4,
          angles: 1,
          position: 1,
          altitude: 0,
          velocity: 0
        }
      }));

      expect(result.current.orbitalParameters?.inclination).toBe('51.65');
      expect(result.current.orbitalParameters?.eccentricity).toBe('0.0003');
      expect(result.current.anomalyAngles?.trueAnomaly).toBe('45.1');
      expect(result.current.currentPosition?.latitude).toBe('45.1');
      expect(result.current.currentPosition?.altitude).toBe('427');
      expect(result.current.currentPosition?.velocity).toBe('27000');
    });

    it('handles different velocity units', () => {
      const mockSatellite = createMockSatellite();
      
      const { result: kmhResult } = renderHook(() => useOrbitalData(mockSatellite, {
        velocityUnit: 'km/h'
      }));
      expect(kmhResult.current.currentPosition?.velocity).toBe('27000.00');

      const { result: kmsResult } = renderHook(() => useOrbitalData(mockSatellite, {
        velocityUnit: 'km/s'
      }));
      expect(kmsResult.current.currentPosition?.velocity).toBe('7.50');

      const { result: msResult } = renderHook(() => useOrbitalData(mockSatellite, {
        velocityUnit: 'm/s'
      }));
      expect(msResult.current.currentPosition?.velocity).toBe('7500.00');
    });

    it('handles different altitude units', () => {
      const mockSatellite = createMockSatellite();
      
      const { result: kmResult } = renderHook(() => useOrbitalData(mockSatellite, {
        altitudeUnit: 'km'
      }));
      expect(kmResult.current.currentPosition?.altitude).toBe('426.9'); // 0.067 * 6371 = 426.853 ≈ 426.9

      const { result: mResult } = renderHook(() => useOrbitalData(mockSatellite, {
        altitudeUnit: 'm'
      }));
      expect(mResult.current.currentPosition?.altitude).toBe('426857.0'); // Actual calculation result
    });

    it('formats time periods correctly', () => {
      const mockSatellite = createMockSatellite({
        orbitalParameters: {
          ...createMockSatellite().orbitalParameters!,
          period: 150.5 // 2h 30m 30s
        }
      });
      const { result } = renderHook(() => useOrbitalData(mockSatellite));

      expect(result.current.orbitalParameters?.period).toBe('2h 30m 30s');
    });

    it('formats time periods without hours when less than 60 minutes', () => {
      const mockSatellite = createMockSatellite({
        orbitalParameters: {
          ...createMockSatellite().orbitalParameters!,
          period: 45.5 // 45m 30s
        }
      });
      const { result } = renderHook(() => useOrbitalData(mockSatellite));

      expect(result.current.orbitalParameters?.period).toBe('45m 30s');
    });

    it('handles missing position data gracefully', () => {
      const mockSatellite = createMockSatellite({
        position: undefined as any,
        velocity: undefined as any
      });
      const { result } = renderHook(() => useOrbitalData(mockSatellite));

      expect(result.current.currentPosition).toEqual({
        latitude: '0.0000',
        longitude: '0.0000',
        altitude: '0',  // formatAltitude returns '0' when input is undefined
        velocity: '0'   // formatVelocity returns '0' when input is undefined
      });
    });
  });

  describe('useSystemFailures', () => {
    it('returns default failure configurations', () => {
      const failures = new Set<string>();
      const { result } = renderHook(() => useSystemFailures(failures));

      expect(result.current.failureConfigs).toEqual([
        { key: 'power', label: 'Power System', icon: '⚡' },
        { key: 'thermal', label: 'Thermal', icon: '🌡️' },
        { key: 'comm', label: 'Communications', icon: '📡' }
      ]);
    });

    it('accepts custom failure configurations', () => {
      const failures = new Set<string>();
      const customFailures = [
        { key: 'navigation', label: 'Navigation', icon: '🧭' },
        { key: 'payload', label: 'Payload', icon: '📦' }
      ];
      
      const { result } = renderHook(() => useSystemFailures(failures, { customFailures }));

      expect(result.current.failureConfigs).toEqual(customFailures);
    });

    it('correctly identifies active failures', () => {
      const failures = new Set(['power', 'thermal']);
      const { result } = renderHook(() => useSystemFailures(failures));

      expect(result.current.isFailureActive('power')).toBe(true);
      expect(result.current.isFailureActive('thermal')).toBe(true);
      expect(result.current.isFailureActive('comm')).toBe(false);
    });

    it('returns correct button styles for active failures', () => {
      const failures = new Set(['power']);
      const { result } = renderHook(() => useSystemFailures(failures));

      const activeStyle = result.current.getFailureButtonStyle('power');
      const inactiveStyle = result.current.getFailureButtonStyle('comm');

      expect(activeStyle).toContain('bg-destructive text-destructive-foreground');
      expect(inactiveStyle).toContain('bg-muted text-muted-foreground hover:bg-muted/80');
    });

    it('includes base button styles for all states', () => {
      const failures = new Set(['power']);
      const { result } = renderHook(() => useSystemFailures(failures));

      const activeStyle = result.current.getFailureButtonStyle('power');
      const inactiveStyle = result.current.getFailureButtonStyle('comm');

      const baseClasses = [
        'w-full',
        'text-left',
        'px-3',
        'py-2',
        'rounded',
        'font-mono',
        'text-xs',
        'uppercase',
        'tracking-wider',
        'transition-colors',
        'flex',
        'items-center'
      ];

      baseClasses.forEach(className => {
        expect(activeStyle).toContain(className);
        expect(inactiveStyle).toContain(className);
      });
    });

    it('updates when failure set changes', () => {
      const initialFailures = new Set<string>();
      const { result, rerender } = renderHook(
        ({ failures }) => useSystemFailures(failures),
        { initialProps: { failures: initialFailures } }
      );

      expect(result.current.isFailureActive('power')).toBe(false);

      const updatedFailures = new Set(['power']);
      rerender({ failures: updatedFailures });

      expect(result.current.isFailureActive('power')).toBe(true);
    });
  });
}); 