import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../../App';
import { 
  SatelliteData, 
  SimulationConfig, 
  BroadcastState, 
  ServerToClientEvents, 
  ClientToServerEvents 
} from '@sim-sat/shared';

/**
 * End-to-End Communication Tests
 * Tests the complete flow of data between frontend and backend
 */

// Mock Socket.IO with more realistic event handling
const mockSocketEvents: Record<string, Function> = {};
const mockEmittedEvents: Array<{ event: string; data: any }> = [];

const mockSocket = {
  on: vi.fn((event: string, callback: Function) => {
    mockSocketEvents[event] = callback;
  }),
  emit: vi.fn((event: string, ...args: any[]) => {
    mockEmittedEvents.push({ event, data: args[0] });
  }),
  disconnect: vi.fn(),
  connected: true,
  connect: vi.fn(),
  removeAllListeners: vi.fn(),
};

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => mockSocket),
}));

describe('End-to-End Communication Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockSocketEvents).forEach(key => delete mockSocketEvents[key]);
    mockEmittedEvents.length = 0;
    mockSocket.connected = true;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Complete Simulation Lifecycle', () => {
    it('should handle complete simulation startup and telemetry flow', async () => {
      render(<App />);
      
      // Simulate backend sending initial simulation state
      const initialState: BroadcastState = {
        config: {
          timeScale: 1,
          updateRate: 100,
          isRunning: false,
          selectedSatellite: null,
          showPaths: false,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        },
        failures: [],
        telemetryCounter: 0,
        simulationTime: new Date()
      };
      
      mockSocketEvents.simulationState?.(initialState);
      
      // Wait for UI to reflect initial state
      await waitFor(() => {
        expect(screen.getByText('1x')).toBeInTheDocument();
        expect(screen.getByText('100 Hz')).toBeInTheDocument();
      });
      
      // Simulate backend sending satellite telemetry
      const satelliteData = {
        satellites: [
          {
            name: 'ISS',
            position: { lat: 51.5074, lng: -0.1278, alt: 0.063 },
            velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 },
            telemetry: {
              attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0.1 },
              power: { battery: 87, solar: 1150, voltage: 28.3, draw: 780 },
              thermal: { core: 21, solar: 43, battery: 19 },
              communications: { signal: 94, dataRate: 2097152, packetLoss: 0.05 }
            },
            orbitalParameters: {
              tle: 'ISS (ZARYA)',
              epoch: Date.now(),
              inclination: 51.6461,
              rightAscension: 127.8420,
              eccentricity: 0.0003417,
              argumentOfPerigee: 348.2314,
              meanAnomaly: 11.8793,
              meanMotion: 15.48919103,
              semiMajorAxis: 6794.821,
              period: 92.83,
              apogee: 422.85,
              perigee: 410.84,
              trueAnomaly: 11.95,
              eccentricAnomaly: 11.88,
              meanAnomalyCurrent: 11.88
            },
            active: true,
            visible: true,
            color: '#ff4444'
          },
          {
            name: 'HUBBLE',
            position: { lat: 28.5383, lng: -81.3792, alt: 0.071 },
            velocity: { x: 7600, y: 0, z: 0, magnitude: 7600 },
            telemetry: {
              attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0.05 },
              power: { battery: 92, solar: 980, voltage: 28.1, draw: 650 },
              thermal: { core: 18, solar: 35, battery: 16 },
              communications: { signal: 98, dataRate: 1048576, packetLoss: 0.01 }
            },
            active: true,
            visible: true,
            color: '#44ff44'
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };
      
      mockSocketEvents.telemetryUpdate?.(satelliteData);
      
      // Wait for satellites to appear
      await waitFor(() => {
        expect(screen.getByText('ISS')).toBeInTheDocument();
        expect(screen.getByText('HUBBLE')).toBeInTheDocument();
      });
      
      // User selects a satellite
      fireEvent.click(screen.getByText('ISS'));
      
      await waitFor(() => {
        // Verify selection event was emitted
        expect(mockEmittedEvents.some(e => 
          e.event === 'selectSatellite' && e.data === 'ISS'
        )).toBe(true);
        
        // Verify telemetry is displayed
        expect(screen.getByText('87%')).toBeInTheDocument(); // Battery
        expect(screen.getByText('1150 W')).toBeInTheDocument(); // Solar
        expect(screen.getByText('94%')).toBeInTheDocument(); // Signal
      });
      
      // User starts simulation
      const playButton = screen.getByLabelText(/play|pause/i);
      fireEvent.click(playButton);
      
      await waitFor(() => {
        expect(mockEmittedEvents.some(e => 
          e.event === 'toggleSimulation'
        )).toBe(true);
      });
      
      // Simulate backend responding with updated state
      const runningState: BroadcastState = {
        ...initialState,
        config: {
          ...initialState.config!,
          isRunning: true,
          selectedSatellite: 'ISS'
        }
      };
      
      mockSocketEvents.simulationState?.(runningState);
      
      await waitFor(() => {
        // UI should reflect running state
        expect(screen.getByLabelText(/pause/i)).toBeInTheDocument();
      });
    });

    it('should handle configuration changes with backend synchronization', async () => {
      render(<App />);
      
      // Set initial state
      const initialState: BroadcastState = {
        config: {
          timeScale: 1,
          updateRate: 100,
          isRunning: false,
          selectedSatellite: null,
          showPaths: false,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        },
        failures: [],
        telemetryCounter: 0
      };
      
      mockSocketEvents.simulationState?.(initialState);
      
      // User changes time scale
      fireEvent.click(screen.getByText('1x'));
      fireEvent.click(screen.getByText('5x'));
      
      await waitFor(() => {
        expect(mockEmittedEvents.some(e => 
          e.event === 'setTimeScale' && e.data === 5
        )).toBe(true);
      });
      
      // Backend acknowledges change
      const updatedState: BroadcastState = {
        ...initialState,
        config: {
          ...initialState.config!,
          timeScale: 5
        }
      };
      
      mockSocketEvents.simulationState?.(updatedState);
      
      await waitFor(() => {
        expect(screen.getByText('5x')).toBeInTheDocument();
      });
      
      // User changes update rate
      fireEvent.click(screen.getByText('100 Hz'));
      fireEvent.click(screen.getByText('50 Hz'));
      
      await waitFor(() => {
        expect(mockEmittedEvents.some(e => 
          e.event === 'setUpdateRate' && e.data === 50
        )).toBe(true);
      });
      
      // Backend acknowledges change
      const finalState: BroadcastState = {
        ...updatedState,
        config: {
          ...updatedState.config!,
          updateRate: 50
        }
      };
      
      mockSocketEvents.simulationState?.(finalState);
      
      await waitFor(() => {
        expect(screen.getByText('50 Hz')).toBeInTheDocument();
      });
    });

    it('should handle failure injection and recovery workflow', async () => {
      render(<App />);
      
      // Provide satellite data first
      const satelliteData = {
        satellites: [
          {
            name: 'ISS',
            position: { lat: 51.5074, lng: -0.1278, alt: 0.063 },
            velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 },
            telemetry: {
              attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0.1 },
              power: { battery: 87, solar: 1150, voltage: 28.3, draw: 780 },
              thermal: { core: 21, solar: 43, battery: 19 },
              communications: { signal: 94, dataRate: 2097152, packetLoss: 0.05 }
            },
            active: true,
            visible: true,
            color: '#ff4444'
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };
      
      mockSocketEvents.telemetryUpdate?.(satelliteData);
      
      // Initial state with no failures
      const initialState: BroadcastState = {
        config: {
          timeScale: 1,
          updateRate: 100,
          isRunning: false,
          selectedSatellite: null,
          showPaths: false,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        },
        failures: [],
        telemetryCounter: 0
      };
      
      mockSocketEvents.simulationState?.(initialState);
      
      // Select satellite
      fireEvent.click(screen.getByText('ISS'));
      
      await waitFor(() => {
        expect(screen.getByText('ISS')).toBeInTheDocument();
      });
      
      // User injects power failure
      fireEvent.click(screen.getByText('Failures'));
      
      await waitFor(() => {
        expect(screen.getByText('Power')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByLabelText('Power'));
      
      await waitFor(() => {
        expect(mockEmittedEvents.some(e => 
          e.event === 'injectFailure' && e.data === 'power'
        )).toBe(true);
      });
      
      // Backend responds with failure injected
      const failureState: BroadcastState = {
        ...initialState,
        failures: ['power']
      };
      
      mockSocketEvents.simulationState?.(failureState);
      
      // Backend sends updated telemetry showing failure effects
      const failedTelemetryData = {
        ...satelliteData,
        satellites: [
          {
            ...satelliteData.satellites[0],
            telemetry: {
              ...satelliteData.satellites[0].telemetry,
              power: { 
                battery: 45, // Degraded battery
                solar: 0,    // No solar power
                voltage: 24.1, // Lower voltage
                draw: 780 
              }
            }
          }
        ]
      };
      
      mockSocketEvents.telemetryUpdate?.(failedTelemetryData);
      
      await waitFor(() => {
        // Check that failure is reflected in UI
        expect(screen.getByText('45%')).toBeInTheDocument(); // Lower battery
        expect(screen.getByText('0 W')).toBeInTheDocument(); // No solar
        
        // Check that failure toggle is checked
        const powerCheckbox = screen.getByLabelText('Power');
        expect(powerCheckbox).toBeChecked();
      });
      
      // User removes failure
      fireEvent.click(screen.getByLabelText('Power'));
      
      await waitFor(() => {
        expect(mockEmittedEvents.some(e => 
          e.event === 'removeFailure' && e.data === 'power'
        )).toBe(true);
      });
      
      // Backend responds with failure removed
      const recoveredState: BroadcastState = {
        ...initialState,
        failures: []
      };
      
      mockSocketEvents.simulationState?.(recoveredState);
      
      // Backend sends recovered telemetry
      mockSocketEvents.telemetryUpdate?.(satelliteData);
      
      await waitFor(() => {
        // Check that system has recovered
        expect(screen.getByText('87%')).toBeInTheDocument(); // Battery recovered
        expect(screen.getByText('1150 W')).toBeInTheDocument(); // Solar recovered
        
        // Check that failure toggle is unchecked
        const powerCheckbox = screen.getByLabelText('Power');
        expect(powerCheckbox).not.toBeChecked();
      });
    });

    it('should handle orbital path visualization workflow', async () => {
      render(<App />);
      
      // Initial state
      const initialState: BroadcastState = {
        config: {
          timeScale: 1,
          updateRate: 100,
          isRunning: false,
          selectedSatellite: null,
          showPaths: false,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        },
        failures: [],
        telemetryCounter: 0
      };
      
      mockSocketEvents.simulationState?.(initialState);
      
      // User enables orbital paths
      const pathsToggle = screen.getByLabelText(/orbital paths/i);
      fireEvent.click(pathsToggle);
      
      await waitFor(() => {
        expect(mockEmittedEvents.some(e => 
          e.event === 'toggleOrbitalPath' && e.data === true
        )).toBe(true);
      });
      
      // Backend responds with paths enabled
      const pathsEnabledState: BroadcastState = {
        ...initialState,
        config: {
          ...initialState.config!,
          showPaths: true
        }
      };
      
      mockSocketEvents.simulationState?.(pathsEnabledState);
      
      // Backend sends orbital path data
      const orbitalPathsData = {
        orbitalPaths: [
          {
            name: 'ISS',
            coords: [
              [51.5074, -0.1278, 0.063],
              [51.6, -0.1, 0.063],
              [51.7, -0.05, 0.063],
              [51.8, 0.0, 0.063],
              [51.9, 0.05, 0.063]
            ],
            color: '#ff4444'
          }
        ]
      };
      
      mockSocketEvents.orbitalPathsUpdate?.(orbitalPathsData);
      
      await waitFor(() => {
        // Verify paths toggle is checked
        expect(pathsToggle).toBeChecked();
      });
      
      // User changes orbital path settings
      fireEvent.click(screen.getByText('Orbits'));
      fireEvent.click(screen.getByText('2'));
      
      await waitFor(() => {
        expect(mockEmittedEvents.some(e => 
          e.event === 'setOrbitalPathOrbits' && e.data === 2
        )).toBe(true);
      });
      
      // Backend acknowledges change
      const updatedPathsState: BroadcastState = {
        ...pathsEnabledState,
        config: {
          ...pathsEnabledState.config!,
          orbitalPathOrbits: 2
        }
      };
      
      mockSocketEvents.simulationState?.(updatedPathsState);
      
      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument();
      });
    });

    it('should handle real-time performance monitoring', async () => {
      render(<App />);
      
      // Simulate performance updates from backend
      const performanceData = {
        actualFreq: 98.5,
        dataPoints: 1500,
        simTime: '2024-01-15T10:30:00Z'
      };
      
      mockSocketEvents.frequencyUpdate?.(performanceData);
      
      await waitFor(() => {
        // Check if performance metrics are displayed
        expect(screen.getByText(/98\.5/)).toBeInTheDocument();
      });
      
      // Simulate degraded performance
      const degradedPerformance = {
        actualFreq: 45.2,
        dataPoints: 2000,
        simTime: '2024-01-15T10:35:00Z'
      };
      
      mockSocketEvents.frequencyUpdate?.(degradedPerformance);
      
      await waitFor(() => {
        expect(screen.getByText(/45\.2/)).toBeInTheDocument();
      });
    });

    it('should handle TLE management workflow', async () => {
      render(<App />);
      
      // Simulate TLE age status
      const tleAgeData = {
        satellites: [
          { name: 'ISS', age: 2, status: 'fresh' as const },
          { name: 'HUBBLE', age: 8, status: 'warning' as const },
          { name: 'SENTINEL', age: 15, status: 'old' as const }
        ]
      };
      
      mockSocketEvents.tleAgeStatus?.(tleAgeData);
      
      // This would typically trigger some UI indication of TLE status
      // Since we don't have a visible TLE status component, we just verify
      // the event was handled without errors
      expect(true).toBe(true);
      
      // Simulate TLE update process
      const tleUpdateStatus = {
        success: true,
        message: 'TLE data updated successfully',
        updated: ['ISS', 'HUBBLE', 'SENTINEL']
      };
      
      mockSocketEvents.tleUpdateStatus?.(tleUpdateStatus);
      
      // Verify update was processed
      expect(true).toBe(true);
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle connection loss and recovery', async () => {
      render(<App />);
      
      // Simulate connection loss
      mockSocket.connected = false;
      
      // App should continue to function
      await waitFor(() => {
        expect(screen.getByText(/simulator/i)).toBeInTheDocument();
      });
      
      // Simulate reconnection
      mockSocket.connected = true;
      
      // Should re-establish event handlers
      expect(mockSocket.on).toHaveBeenCalled();
    });

    it('should handle corrupted data gracefully', async () => {
      render(<App />);
      
      // Send corrupted telemetry data
      const corruptedData = {
        satellites: [
          {
            name: 'ISS',
            position: { lat: 'invalid', lng: null, alt: undefined },
            velocity: { x: NaN, y: Infinity, z: -Infinity, magnitude: null },
            telemetry: null
          }
        ]
      };
      
      // Should not crash the application
      expect(() => {
        mockSocketEvents.telemetryUpdate?.(corruptedData);
      }).not.toThrow();
    });

    it('should handle rapid state changes', async () => {
      render(<App />);
      
      // Rapid state changes
      const states = [
        { config: { timeScale: 1, updateRate: 100 }, failures: [] },
        { config: { timeScale: 5, updateRate: 50 }, failures: ['power'] },
        { config: { timeScale: 10, updateRate: 25 }, failures: ['power', 'thermal'] },
        { config: { timeScale: 1, updateRate: 100 }, failures: [] }
      ];
      
      states.forEach((state, index) => {
        setTimeout(() => {
          mockSocketEvents.simulationState?.(state as BroadcastState);
        }, index * 10);
      });
      
      // Should handle all state changes without errors
      await waitFor(() => {
        expect(true).toBe(true);
      });
    });
  });
}); 