import { renderHook, act } from '@testing-library/react';
import { vi, describe, beforeEach, it, expect } from 'vitest';
import type { SimulationConfig } from '@sim-sat/shared';
import { useSimulatorConfig } from '../hooks/useSimulatorConfig';
import { useFailureManagement } from '../hooks/useFailureManagement';
import { useCompactControls } from '../hooks/useCompactControls';

// Mock PreferencesContext
const mockUpdatePreference = vi.fn();
const mockPreferences = {
  timeScale: 1.0,
  updateRate: 20,
  isFollowing: false,
  showPaths: true,
  orbitalPathOrbits: 1,
  orbitalPathResolution: 2
};

vi.mock('../../../contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    preferences: mockPreferences,
    updatePreference: mockUpdatePreference
  })
}));

const createMockConfig = (overrides?: Partial<SimulationConfig>): SimulationConfig => ({
  timeScale: 1.0,
  updateRate: 20,
  isRunning: false,
  selectedSatellite: 'ISS (ZARYA)',
  showPaths: true,
  isFollowing: false,
  orbitalPathOrbits: 1,
  orbitalPathResolution: 2,
  ...overrides
});

describe('SimulatorControls Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useSimulatorConfig', () => {
    it('should return current preferences values', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      expect(result.current.timeScale).toBe(1.0);
      expect(result.current.updateRate).toBe(20);
      expect(result.current.isFollowing).toBe(false);
      expect(result.current.showPaths).toBe(true);
      expect(result.current.orbitalPathOrbits).toBe(1);
      expect(result.current.orbitalPathResolution).toBe(2);
    });

    it('should update time scale correctly', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      act(() => {
        result.current.updateTimeScale(5.0);
      });

      expect(mockUpdatePreference).toHaveBeenCalledWith('timeScale', 5.0);
      expect(mockOnChange).toHaveBeenCalledWith({ timeScale: 5.0 });
    });

    it('should update update rate correctly', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      act(() => {
        result.current.updateUpdateRate(60);
      });

      expect(mockUpdatePreference).toHaveBeenCalledWith('updateRate', 60);
      expect(mockOnChange).toHaveBeenCalledWith({ updateRate: 60 });
    });

    it('should toggle follow correctly', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      act(() => {
        result.current.toggleFollow();
      });

      expect(mockUpdatePreference).toHaveBeenCalledWith('isFollowing', true);
      expect(mockOnChange).toHaveBeenCalledWith({ isFollowing: true });
    });

    it('should toggle paths correctly', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      act(() => {
        result.current.togglePaths();
      });

      expect(mockUpdatePreference).toHaveBeenCalledWith('showPaths', false);
      expect(mockOnChange).toHaveBeenCalledWith({ showPaths: false });
    });

    it('should update orbital path orbits correctly', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      act(() => {
        result.current.updateOrbitalPathOrbits(3);
      });

      expect(mockUpdatePreference).toHaveBeenCalledWith('orbitalPathOrbits', 3);
      expect(mockOnChange).toHaveBeenCalledWith({ orbitalPathOrbits: 3 });
    });

    it('should update orbital path resolution correctly', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      act(() => {
        result.current.updateOrbitalPathResolution(5.0);
      });

      expect(mockUpdatePreference).toHaveBeenCalledWith('orbitalPathResolution', 5.0);
      expect(mockOnChange).toHaveBeenCalledWith({ orbitalPathResolution: 5.0 });
    });

    it('should reset view correctly', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      act(() => {
        result.current.resetView();
      });

      expect(mockUpdatePreference).toHaveBeenCalledWith('isFollowing', false);
      expect(mockOnChange).toHaveBeenCalledWith({ isFollowing: false });
    });

    it('should toggle simulation correctly', () => {
      const mockConfig = createMockConfig();
      const mockOnChange = vi.fn();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig, { onChange: mockOnChange })
      );

      act(() => {
        result.current.toggleSimulation(true);
      });

      expect(mockOnChange).toHaveBeenCalledWith({ isRunning: true });
    });

    it('should work without onChange callback', () => {
      const mockConfig = createMockConfig();
      
      const { result } = renderHook(() => 
        useSimulatorConfig(mockConfig)
      );

      expect(() => {
        act(() => {
          result.current.updateTimeScale(2.0);
        });
      }).not.toThrow();

      expect(mockUpdatePreference).toHaveBeenCalledWith('timeScale', 2.0);
    });
  });

  describe('useFailureManagement', () => {
    it('should return correct initial state', () => {
      const failures = new Set(['power']);
      const mockOnFailureToggle = vi.fn();
      
      const { result } = renderHook(() => 
        useFailureManagement(failures, { onFailureToggle: mockOnFailureToggle })
      );

      expect(result.current.failures).toBe(failures);
      expect(result.current.hasAnyFailures).toBe(true);
      expect(result.current.activeFailureCount).toBe(1);
      expect(result.current.isFailureActive('power')).toBe(true);
      expect(result.current.isFailureActive('thermal')).toBe(false);
    });

    it('should return correct button variants', () => {
      const failures = new Set(['power']);
      const mockOnFailureToggle = vi.fn();
      
      const { result } = renderHook(() => 
        useFailureManagement(failures, { onFailureToggle: mockOnFailureToggle })
      );

      expect(result.current.getFailureButtonVariant('power')).toBe('destructive');
      expect(result.current.getFailureButtonVariant('thermal')).toBe('outline');
    });

    it('should toggle failure correctly', () => {
      const failures = new Set<string>();
      const mockOnFailureToggle = vi.fn();
      
      const { result } = renderHook(() => 
        useFailureManagement(failures, { onFailureToggle: mockOnFailureToggle })
      );

      act(() => {
        result.current.toggleFailure('power');
      });

      expect(mockOnFailureToggle).toHaveBeenCalledWith('power');
    });

    it('should handle empty failures set', () => {
      const failures = new Set<string>();
      const mockOnFailureToggle = vi.fn();
      
      const { result } = renderHook(() => 
        useFailureManagement(failures, { onFailureToggle: mockOnFailureToggle })
      );

      expect(result.current.hasAnyFailures).toBe(false);
      expect(result.current.activeFailureCount).toBe(0);
      expect(result.current.isFailureActive('power')).toBe(false);
    });

    it('should work with custom failure definitions', () => {
      const failures = new Set<string>();
      const mockOnFailureToggle = vi.fn();
      const customFailures = [
        { key: 'navigation', label: 'Navigation', icon: vi.fn(), description: 'Nav failure' }
      ];
      
      const { result } = renderHook(() => 
        useFailureManagement(failures, { 
          onFailureToggle: mockOnFailureToggle,
          failureDefinitions: customFailures
        })
      );

      expect(result.current.failureDefinitions).toEqual(customFailures);
    });

    it('should work without failure toggle handler', () => {
      const failures = new Set(['power']);
      
      const { result } = renderHook(() => 
        useFailureManagement(failures)
      );

      expect(() => {
        act(() => {
          result.current.toggleFailure('power');
        });
      }).not.toThrow();
    });

    it('should update when failures set changes', () => {
      const initialFailures = new Set<string>();
      const { result, rerender } = renderHook(
        ({ failures }) => useFailureManagement(failures),
        { initialProps: { failures: initialFailures } }
      );

      expect(result.current.hasAnyFailures).toBe(false);

      const updatedFailures = new Set(['power', 'thermal']);
      rerender({ failures: updatedFailures });

      expect(result.current.hasAnyFailures).toBe(true);
      expect(result.current.activeFailureCount).toBe(2);
      expect(result.current.isFailureActive('power')).toBe(true);
      expect(result.current.isFailureActive('thermal')).toBe(true);
    });
  });

  describe('useCompactControls', () => {
    it('should provide time scale options', () => {
      const { result } = renderHook(() => useCompactControls());

      expect(result.current.timeScaleOptions).toHaveLength(8);
      expect(result.current.timeScaleOptions[0]).toEqual({
        value: 0.1,
        label: '0.1x',
        displayValue: '0.1x'
      });
      expect(result.current.timeScaleOptions[7]).toEqual({
        value: 50,
        label: '50x',
        displayValue: '50x'
      });
    });

    it('should provide update rate options', () => {
      const { result } = renderHook(() => useCompactControls());

      expect(result.current.updateRateOptions).toHaveLength(6);
      expect(result.current.updateRateOptions[0]).toEqual({
        value: 10,
        label: '10Hz',
        displayValue: '10Hz'
      });
      expect(result.current.updateRateOptions[5]).toEqual({
        value: 100,
        label: '100Hz',
        displayValue: '100Hz'
      });
    });

    it('should format time scale correctly', () => {
      const { result } = renderHook(() => useCompactControls());

      expect(result.current.formatTimeScale(1)).toBe('1x');
      expect(result.current.formatTimeScale(2.5)).toBe('2.5x');
      expect(result.current.formatTimeScale(10)).toBe('10x');
    });

    it('should format update rate correctly', () => {
      const { result } = renderHook(() => useCompactControls());

      expect(result.current.formatUpdateRate(20)).toBe('20Hz');
      expect(result.current.formatUpdateRate(60)).toBe('60Hz');
      expect(result.current.formatUpdateRate(100)).toBe('100Hz');
    });

    it('should return stable references', () => {
      const { result, rerender } = renderHook(() => useCompactControls());

      const timeScaleOptions1 = result.current.timeScaleOptions;
      const updateRateOptions1 = result.current.updateRateOptions;

      rerender();

      expect(result.current.timeScaleOptions).toBe(timeScaleOptions1);
      expect(result.current.updateRateOptions).toBe(updateRateOptions1);
    });
  });
}); 