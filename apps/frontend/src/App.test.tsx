import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { io } from 'socket.io-client';
import App from './App';
import type { SatelliteData } from '@sim-sat/shared';

// Mock socket.io-client
const mockSocket = {
  on: vi.fn(),
  emit: vi.fn(),
  close: vi.fn(),
  connected: false,
  id: 'test-socket-id',
};

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => mockSocket),
}));

// Mock the GlobeVisualization component that uses Cesium (WebGL)
vi.mock('./components/GlobeVisualization/GlobeVisualization', () => ({
  GlobeVisualization: ({ satellites }: { satellites: SatelliteData[] }) => (
    <div data-testid="globe-visualization">
      Globe with {satellites.length} satellites
    </div>
  )
}));

// Mock shared package functions
vi.mock('@sim-sat/shared', async () => {
  const actual = await vi.importActual('@sim-sat/shared');
  return {
    ...actual,
    loadSatelliteDatabase: vi.fn().mockResolvedValue({
      satellites: {
        'ISS (ZARYA)': 'mock-tle-data'
      }
    }),
    convertToTLEItems: vi.fn().mockReturnValue([
      { id: 'iss', name: 'ISS (ZARYA)', isActive: true }
    ])
  };
});

describe('App Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSocket.on.mockClear();
    mockSocket.emit.mockClear();
    mockSocket.close.mockClear();
  });

  describe('Initial State', () => {
    it('should render loading screen initially', () => {
      render(<App />);
      
      expect(screen.getByText('SatSim Demo App')).toBeInTheDocument();
      expect(screen.getByText('ESTABLISHING CONNECTION...')).toBeInTheDocument();
      expect(screen.getByText('0 SATELLITES')).toBeInTheDocument();
      expect(screen.getByText('0 ORBITAL PATHS')).toBeInTheDocument();
    });

    it('should initialize socket connection', () => {
      render(<App />);
      
      expect(io).toHaveBeenCalledWith('http://localhost:3001');
      expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('telemetryUpdate', expect.any(Function));
    });

    it('should cleanup socket on unmount', () => {
      const { unmount } = render(<App />);
      
      unmount();
      
      expect(mockSocket.close).toHaveBeenCalled();
    });
  });

  describe('Socket Events', () => {
    it('should register all required socket event handlers', () => {
      render(<App />);
      
      const expectedEvents = [
        'connect',
        'disconnect', 
        'telemetryUpdate',
        'orbitalPathsUpdate',
        'simulationState',
        'frequencyUpdate'
      ];

      expectedEvents.forEach(event => {
        expect(mockSocket.on).toHaveBeenCalledWith(event, expect.any(Function));
      });
    });

    it('should handle connection event', () => {
      render(<App />);
      
      const connectCall = mockSocket.on.mock.calls.find((call: unknown[]) => call[0] === 'connect');
      expect(connectCall).toBeDefined();
      
      act(() => {
        connectCall![1](); // Trigger connect event
      });
      
      expect(screen.getByText('LOADING ORBITAL DATA...')).toBeInTheDocument();
    });

    it('should handle telemetry update', () => {
      render(<App />);
      
      const telemetryCall = mockSocket.on.mock.calls.find((call: unknown[]) => call[0] === 'telemetryUpdate');
      expect(telemetryCall).toBeDefined();
      
      const mockTelemetryData = {
        satellites: [],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };
      
      act(() => {
        telemetryCall![1](mockTelemetryData);
      });
      
      // Should not crash with empty satellite data
      expect(telemetryCall).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed telemetry data gracefully', () => {
      render(<App />);
      
      const telemetryCall = mockSocket.on.mock.calls.find((call: unknown[]) => call[0] === 'telemetryUpdate');
      
      expect(() => {
        act(() => {
          telemetryCall![1]({
            satellites: null, // Invalid data
            simulationTime: 'invalid-date',
            sunPosition: undefined
          });
        });
      }).not.toThrow();
    });

    it('should handle socket disconnection', () => {
      render(<App />);
      
      const disconnectCall = mockSocket.on.mock.calls.find((call: unknown[]) => call[0] === 'disconnect');
      expect(disconnectCall).toBeDefined();
      
      expect(() => {
        act(() => {
          disconnectCall![1]();
        });
      }).not.toThrow();
    });
  });

  describe('Component Integration', () => {
    it('should transition to main UI after connection and data load', () => {
      render(<App />);
      
      // Trigger connect
      const connectCall = mockSocket.on.mock.calls.find((call: unknown[]) => call[0] === 'connect');
      act(() => {
        connectCall![1]();
      });
      
      // Trigger telemetry with valid data
      const telemetryCall = mockSocket.on.mock.calls.find((call: unknown[]) => call[0] === 'telemetryUpdate');
      const satelliteData = [{
        name: 'ISS (ZARYA)',
        satrec: {},
        position: { lat: 45, lng: -123, alt: 0.067 },
        velocity: { x: 1, y: 1, z: 1, magnitude: 1 },
        telemetry: {
          attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0 },
          power: { battery: 100, solar: 100, voltage: 28, draw: 100 },
          thermal: { core: 20, solar: 20, battery: 20 },
          communications: { signal: 100, dataRate: 1000, packetLoss: 0 }
        },
        color: '#ff0000',
        active: true,
        visible: true
      }];
      
      act(() => {
        telemetryCall![1]({
          satellites: satelliteData,
          simulationTime: new Date(),
          sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
        });
      });
    
      expect(screen.queryByText('ESTABLISHING CONNECTION...')).not.toBeInTheDocument();
    });
  });

  describe('State Management', () => {
    it('should maintain socket connection state', () => {
      render(<App />);
      
      expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
    });

    it('should handle frequency updates', () => {
      render(<App />);
      
      const frequencyCall = mockSocket.on.mock.calls.find((call: unknown[]) => call[0] === 'frequencyUpdate');
      expect(frequencyCall).toBeDefined();
      
      act(() => {
        frequencyCall![1]({
          actualFreq: 25.5,
          dataPoints: 1000,
          simTime: '2023-08-20T10:30:00Z'
        });
      });
      
      // Should handle frequency data without error
      expect(frequencyCall).toBeDefined();
    });
  });
});
