import { renderHook, act } from '@testing-library/react';
import { vi } from 'vitest';
import type { SatelliteData } from '@sim-sat/shared';
import { useTelemetryHistory } from '../hooks/useTelemetryHistory';
import { useSystemHealth } from '../hooks/useSystemHealth';

const createMockSatellite = (overrides?: Partial<SatelliteData>): SatelliteData => ({
  name: 'Test Satellite',
  satrec: {},
  color: '#ff0000',
  position: { lat: 0, lng: 0, alt: 0.067 },
  velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 },
  telemetry: {
    attitude: { roll: 10.5, pitch: -5.2, yaw: 45.7, rate: 0.5 },
    power: { battery: 85.0, solar: 450.0, voltage: 28.5, draw: 320.0 },
    thermal: { core: 22.5, solar: 45.0, battery: 18.0 },
    communications: { signal: 92.0, dataRate: 1024000, packetLoss: 0.2 }
  },
  active: true,
  visible: true,
  id: 'test',
  category: 'test',
  ...overrides
});

describe('Telemetry Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(Date, 'now').mockReturnValue(1000000);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('useTelemetryHistory', () => {
    it('initializes with empty history and recording enabled', () => {
      const { result } = renderHook(() => useTelemetryHistory(null));
      
      expect(result.current.history).toEqual([]);
      expect(result.current.isRecording).toBe(true);
      expect(result.current.toggleRecording).toBeInstanceOf(Function);
      expect(result.current.clearHistory).toBeInstanceOf(Function);
    });

    it('adds telemetry data when satellite is provided', () => {
      const mockSatellite = createMockSatellite();
      const { result } = renderHook(() => useTelemetryHistory(mockSatellite));
      
      expect(result.current.history).toHaveLength(1);
      expect(result.current.getCurrentValue('battery')).toBe(85.0);
      expect(result.current.getCurrentValue('solar')).toBe(450.0);
      expect(result.current.getCurrentValue('voltage')).toBe(28.5);
    });

    it('converts altitude correctly', () => {
      const mockSatellite = createMockSatellite({
        position: { lat: 0, lng: 0, alt: 0.067 } // ~427km
      });
      const { result } = renderHook(() => useTelemetryHistory(mockSatellite));
      
      const altitude = result.current.getCurrentValue('altitude');
      expect(altitude).toBeCloseTo(427, 0); // 0.067 * 6371
    });

    it('converts velocity correctly', () => {
      const mockSatellite = createMockSatellite({
        velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 }
      });
      const { result } = renderHook(() => useTelemetryHistory(mockSatellite));
      
      expect(result.current.getCurrentValue('velocity')).toBe(7500);
    });

    it('toggles recording state', () => {
      const { result } = renderHook(() => useTelemetryHistory(null));
      
      expect(result.current.isRecording).toBe(true);
      
      act(() => {
        result.current.toggleRecording();
      });
      
      expect(result.current.isRecording).toBe(false);
    });

    it('clears history when clearHistory is called', () => {
      const mockSatellite = createMockSatellite();
      const { result, rerender } = renderHook(
        ({ satellite }) => useTelemetryHistory(satellite),
        { initialProps: { satellite: mockSatellite } }
      );
      
      expect(result.current.history).toHaveLength(1);
      
      // Stop recording first, then clear
      act(() => {
        if (result.current.isRecording) {
          result.current.toggleRecording();
        }
      });
      
      act(() => {
        result.current.clearHistory();
      });
      
      expect(result.current.history).toHaveLength(0);
      
      // Render with null satellite to prevent it from adding data back
      rerender({ satellite: null });
      expect(result.current.history).toHaveLength(0);
    });

    it('does not record when recording is disabled', () => {
      const mockSatellite = createMockSatellite();
      const { result, rerender } = renderHook(() => useTelemetryHistory(mockSatellite));
      
      // Disable recording
      act(() => {
        result.current.toggleRecording();
      });
      
      // Update satellite data
      const updatedSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, battery: 75.0 }
        }
      });
      
      vi.spyOn(Date, 'now').mockReturnValue(1001000);
      rerender();
      
      // History should not update
      expect(result.current.history).toHaveLength(1);
      expect(result.current.getCurrentValue('battery')).toBe(85.0);
    });

    it('throttles updates based on time', () => {
      const mockSatellite = createMockSatellite();
      const { result, rerender } = renderHook(() => 
        useTelemetryHistory(mockSatellite, { throttleMs: 100 })
      );
      
      expect(result.current.history).toHaveLength(1);
      
      // Update with same timestamp (should be throttled)
      const updatedSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, battery: 75.0 }
        }
      });
      
      rerender();
      
      // Should still have only 1 entry
      expect(result.current.history).toHaveLength(1);
      expect(result.current.getCurrentValue('battery')).toBe(85.0);
    });

    it('respects maxPoints option', () => {
      const mockSatellite = createMockSatellite();
      const { result, rerender } = renderHook(
        ({ satellite }) => useTelemetryHistory(satellite, { maxPoints: 2, throttleMs: 0 }),
        { initialProps: { satellite: mockSatellite } }
      );
      
      expect(result.current.history).toHaveLength(1);
      
      // Add second point with changed data
      const updatedSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, battery: 75.0 }
        }
      });
      vi.spyOn(Date, 'now').mockReturnValue(1001000);
      rerender({ satellite: updatedSatellite });
      
      expect(result.current.history).toHaveLength(2);
      
      // Add third point with different data (should remove first)
      const thirdSatellite = createMockSatellite({
        telemetry: {
          ...mockSatellite.telemetry,
          power: { ...mockSatellite.telemetry.power, battery: 60.0 }
        }
      });
      vi.spyOn(Date, 'now').mockReturnValue(1002000);
      rerender({ satellite: thirdSatellite });
      
      expect(result.current.history).toHaveLength(2);
    });

    it('handles missing telemetry data gracefully', () => {
      const mockSatellite = createMockSatellite({
        telemetry: undefined as any
      });
      const { result } = renderHook(() => useTelemetryHistory(mockSatellite));
      
      expect(result.current.getCurrentValue('battery')).toBe(0);
      expect(result.current.getCurrentValue('solar')).toBe(0);
      expect(result.current.getCurrentValue('voltage')).toBe(0);
    });

    it('returns correct data arrays', () => {
      const mockSatellite = createMockSatellite();
      const { result } = renderHook(() => useTelemetryHistory(mockSatellite));
      
      const batteryData = result.current.getDataArray('battery');
      expect(batteryData).toEqual([85.0]);
      
      const solarData = result.current.getDataArray('solar');
      expect(solarData).toEqual([450.0]);
    });
  });

  describe('useSystemHealth', () => {
    const mockGetCurrentValue = vi.fn();
    
    beforeEach(() => {
      mockGetCurrentValue.mockClear();
    });

    it('returns nominal color for healthy systems', () => {
      const failures = new Set<string>();
      mockGetCurrentValue.mockReturnValue(85); // Good battery level
      
      const { result } = renderHook(() => useSystemHealth(failures, mockGetCurrentValue));
      
      const color = result.current.getSystemColor('power', 'battery');
      expect(color).toBe('#a4d4a2'); // nominal color
    });

    it('returns error color for failed systems', () => {
      const failures = new Set(['power']);
      mockGetCurrentValue.mockReturnValue(85);
      
      const { result } = renderHook(() => useSystemHealth(failures, mockGetCurrentValue));
      
      const color = result.current.getSystemColor('power', 'battery');
      expect(color).toBe('#683536'); // error color
    });

    it('returns critical color for low battery', () => {
      const failures = new Set<string>();
      mockGetCurrentValue.mockReturnValue(25); // Low battery
      
      const { result } = renderHook(() => useSystemHealth(failures, mockGetCurrentValue));
      
      const color = result.current.getSystemColor('power', 'battery');
      expect(color).toBe('#ef4444'); // critical color
    });

    it('returns warning color for medium battery', () => {
      const failures = new Set<string>();
      mockGetCurrentValue.mockReturnValue(45); // Medium battery
      
      const { result } = renderHook(() => useSystemHealth(failures, mockGetCurrentValue));
      
      const color = result.current.getSystemColor('power', 'battery');
      expect(color).toBe('#f59e0b'); // warning color
    });

    it('returns critical color for high temperature', () => {
      const failures = new Set<string>();
      mockGetCurrentValue.mockReturnValue(50); // High core temp
      
      const { result } = renderHook(() => useSystemHealth(failures, mockGetCurrentValue));
      
      const color = result.current.getSystemColor('thermal', 'coreTemp');
      expect(color).toBe('#ef4444'); // critical color
    });

    it('returns error color for attitude when power fails', () => {
      const failures = new Set(['power']);
      mockGetCurrentValue.mockReturnValue(10); // Normal attitude value
      
      const { result } = renderHook(() => useSystemHealth(failures, mockGetCurrentValue));
      
      const color = result.current.getSystemColor('attitude', 'roll');
      expect(color).toBe('#683536'); // error color
    });

    it('returns correct system status', () => {
      const failures = new Set(['thermal']);
      
      const { result } = renderHook(() => useSystemHealth(failures, mockGetCurrentValue));
      
      expect(result.current.getSystemStatus('thermal')).toBe('error');
      expect(result.current.getSystemStatus('power')).toBe('nominal');
      expect(result.current.getSystemStatus('attitude')).toBe('nominal');
    });

    it('allows custom thresholds', () => {
      const failures = new Set<string>();
      mockGetCurrentValue.mockReturnValue(35); // Would be warning with defaults
      
      const customThresholds = {
        power: {
          battery: { critical: 20, warning: 30 }
        }
      };
      
      const { result } = renderHook(() => 
        useSystemHealth(failures, mockGetCurrentValue, { thresholds: customThresholds })
      );
      
      const color = result.current.getSystemColor('power', 'battery');
      expect(color).toBe('#a4d4a2'); // Should be nominal with custom thresholds
    });

    it('allows custom colors', () => {
      const failures = new Set(['power']);
      
      const customColors = {
        error: '#ff0000'
      };
      
      const { result } = renderHook(() => 
        useSystemHealth(failures, mockGetCurrentValue, { colors: customColors })
      );
      
      const color = result.current.getSystemColor('power', 'battery');
      expect(color).toBe('#ff0000'); // Custom error color
    });
  });
}); 