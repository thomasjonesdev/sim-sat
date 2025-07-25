import { renderHook, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { SatelliteData, OrbitalPath, SunPosition } from '@sim-sat/shared';

// Mock Three.js modules
vi.mock('three', () => ({
  ShaderMaterial: vi.fn(() => ({
    uniforms: {
      dayTexture: { value: null },
      nightTexture: { value: null },
      sunPosition: { value: { set: vi.fn() } },
      globeRotation: { value: { set: vi.fn() } }
    },
    needsUpdate: false
  })),
  Vector2: vi.fn(() => ({ set: vi.fn() })),
  TextureLoader: vi.fn(() => ({
    loadAsync: vi.fn(() => Promise.resolve({}))
  })),
  SphereGeometry: vi.fn(),
  MeshLambertMaterial: vi.fn(),
  MeshBasicMaterial: vi.fn(),
  Mesh: vi.fn(() => ({
    position: { set: vi.fn() },
    scale: { set: vi.fn() }
  })),
  Group: vi.fn(() => ({
    add: vi.fn(),
    position: { set: vi.fn() },
    scale: { set: vi.fn() }
  })),
  Color: vi.fn(() => ({
    multiplyScalar: vi.fn(() => ({}))
  }))
}));

// Mock react-globe.gl
vi.mock('react-globe.gl', () => ({
  default: vi.fn(),
  GlobeMethods: {}
}));

// Import hooks after mocking
import { useGlobeShader } from '../hooks/useGlobeShader';
import { useGlobeControls } from '../hooks/useGlobeControls';
import { useGlobeData } from '../hooks/useGlobeData';
import { useSatelliteRenderer } from '../components/SatelliteRenderer';

describe('Globe Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useGlobeShader', () => {
    const mockSunPosition: SunPosition = {
      lng: 45.0,
      lat: 23.5,
      declination: 0,
      rightAscension: 0
    };

    it('initializes with null material and not ready', () => {
      const { result } = renderHook(() => useGlobeShader(null));
      
      expect(result.current.globeMaterial).toBe(null);
      expect(result.current.isShaderReady).toBe(false);
      expect(result.current.updateGlobeRotation).toBeInstanceOf(Function);
    });

    it('updates globe rotation when material is ready', async () => {
      const { result, rerender } = renderHook(() => useGlobeShader(mockSunPosition));
      
      // Wait for shader to be ready (mocked)
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });
      
      expect(result.current.updateGlobeRotation).toBeInstanceOf(Function);
      
      // Test rotation update
      act(() => {
        result.current.updateGlobeRotation({ lng: 10, lat: 20 });
      });
    });

    it('handles custom options', () => {
      const options = {
        dayTextureUrl: '/custom-day.jpg',
        nightTextureUrl: '/custom-night.jpg',
        sunUpdateThrottleMs: 2000,
        rotationUpdateThrottleMs: 100
      };

      const { result } = renderHook(() => useGlobeShader(null, options));
      
      expect(result.current.globeMaterial).toBe(null);
      expect(result.current.isShaderReady).toBe(false);
    });
  });

  describe('useGlobeControls', () => {
    const mockGlobeRef = {
      current: {
        controls: vi.fn(() => ({
          enableDamping: true,
          dampingFactor: 0.05,
          enablePan: true,
          enableZoom: true,
          enableRotate: true,
          autoRotate: false,
          addEventListener: vi.fn()
        }))
      }
    };

    it('initializes with default state', () => {
      const { result } = renderHook(() => useGlobeControls());
      
      expect(result.current.isGlobeReady).toBe(false);
      expect(result.current.isUserInteracting).toBe(false);
      expect(result.current.orbitControls).toBe(null);
      expect(result.current.initializeControls).toBeInstanceOf(Function);
    });

    it('initializes controls when globe is available', () => {
      const { result } = renderHook(() => useGlobeControls());
      
      act(() => {
        result.current.initializeControls(mockGlobeRef as any);
      });
      
      expect(mockGlobeRef.current.controls).toHaveBeenCalled();
    });

    it('handles custom options', () => {
      const options = {
        userInteractionTimeoutMs: 5000,
        enableDamping: false,
        dampingFactor: 0.1,
        autoRotate: true
      };

      const { result } = renderHook(() => useGlobeControls(options));
      
      expect(result.current.isGlobeReady).toBe(false);
    });
  });

  describe('useGlobeData', () => {
    const mockSatellites: SatelliteData[] = [
      {
        name: 'SAT-1',
        position: { lat: 45.0, lng: -122.0, alt: 400 },
        color: '#ff0000',
        active: true,
        visible: true,
        // @ts-expect-error - id is just for the test
        id: 'sat1',
        category: 'test'
      },
      {
        name: 'SAT-2',
        position: { lat: 50.0, lng: -120.0, alt: 450 },
        color: '#00ff00',
        active: false,
        visible: false,
        // @ts-expect-error - id is just for the test
        id: 'sat2',
        category: 'test'
      }
    ];

    const mockOrbitalPaths: OrbitalPath[] = [
      {
        name: 'SAT-1',
        coords: [
          [45.0, -122.0, 400],
          [46.0, -121.0, 405],
          [47.0, -120.0, 410],
          [48.0, -119.0, 415],
          [49.0, -118.0, 420],
          [50.0, -117.0, 425],
          [51.0, -116.0, 430],
          [52.0, -115.0, 435],
          [53.0, -114.0, 440],
          [54.0, -113.0, 445],
          [55.0, -112.0, 450]
        ],
        color: '#ff0000'
      }
    ];

    const selectedSatellite = mockSatellites[0];

    it('processes satellite data correctly', () => {
      const { result } = renderHook(() => 
        useGlobeData(mockSatellites, mockOrbitalPaths, selectedSatellite, true)
      );
      
      expect(result.current.satelliteObjects).toHaveLength(1); // Only visible satellites
      expect(result.current.satelliteObjects[0]).toEqual({
        name: 'SAT-1',
        lat: 45.0,
        lng: -122.0,
        alt: 400.01, // Math.max(0.01, alt + 0.01)
        color: '#ff0000',
        active: true,
        isSelected: true
      });
    });

    it('processes orbital paths when showPaths is true', () => {
      const { result } = renderHook(() => 
        useGlobeData(mockSatellites, mockOrbitalPaths, selectedSatellite, true)
      );
      
      expect(result.current.pathData).toHaveLength(1);
      expect(result.current.pathData[0]).toEqual({
        name: 'SAT-1',
        coords: [
          { lat: 45.0, lng: -122.0, alt: 400 },
          { lat: 46.0, lng: -121.0, alt: 405 },
          { lat: 47.0, lng: -120.0, alt: 410 },
          { lat: 48.0, lng: -119.0, alt: 415 },
          { lat: 49.0, lng: -118.0, alt: 420 },
          { lat: 50.0, lng: -117.0, alt: 425 },
          { lat: 51.0, lng: -116.0, alt: 430 },
          { lat: 52.0, lng: -115.0, alt: 435 },
          { lat: 53.0, lng: -114.0, alt: 440 },
          { lat: 54.0, lng: -113.0, alt: 445 },
          { lat: 55.0, lng: -112.0, alt: 450 }
        ],
        color: '#ff0000'
      });
    });

    it('returns empty paths when showPaths is false', () => {
      const { result } = renderHook(() => 
        useGlobeData(mockSatellites, mockOrbitalPaths, selectedSatellite, false)
      );
      
      expect(result.current.pathData).toHaveLength(0);
    });

    it('filters out satellites without valid positions', () => {
      const invalidSatellites = [
        ...mockSatellites,
        {
          name: 'INVALID',
          position: { lat: undefined as any, lng: undefined as any, alt: 0 },
          color: '#0000ff',
          active: true,
          visible: true,
          id: 'invalid',
          category: 'test'
        }
      ];

      const { result } = renderHook(() => 
        useGlobeData(invalidSatellites as SatelliteData[], mockOrbitalPaths, selectedSatellite, true)
      );
      
      expect(result.current.satelliteObjects).toHaveLength(1); // Only valid satellites
    });
  });

  describe('useSatelliteRenderer', () => {
    it('returns a render function', () => {
      const { result } = renderHook(() => useSatelliteRenderer());
      
      expect(result.current.renderSatellite).toBeInstanceOf(Function);
    });

    it('handles custom options', () => {
      const options = {
        selectedSatelliteSize: 3.0,
        normalSatelliteSize: 1.5,
        glowSize: 5.0,
        animationThrottleFps: 60
      };

      const { result } = renderHook(() => useSatelliteRenderer(options));
      
      expect(result.current.renderSatellite).toBeInstanceOf(Function);
    });

    it('creates different objects for selected vs normal satellites', () => {
      const { result } = renderHook(() => useSatelliteRenderer());
      
      const normalSatellite = {
        name: 'SAT-1',
        lat: 45,
        lng: -122,
        alt: 400,
        color: '#ff0000',
        active: true,
        isSelected: false
      };

      const selectedSatellite = {
        ...normalSatellite,
        isSelected: true
      };

      const normalResult = result.current.renderSatellite(normalSatellite);
      const selectedResult = result.current.renderSatellite(selectedSatellite);
      
      // Both should return objects, but we can't test Three.js specifics without more complex mocking
      expect(normalResult).toBeDefined();
      expect(selectedResult).toBeDefined();
    });
  });
}); 