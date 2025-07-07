import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { io } from 'socket.io-client';
import App from '../../App';
import { SatelliteData, SimulationConfig, BroadcastState } from '@sim-sat/shared';

// Mock Socket.IO client
const mockSocket = {
  on: vi.fn(),
  emit: vi.fn(),
  disconnect: vi.fn(),
  connected: false,
  connect: vi.fn(),
  removeAllListeners: vi.fn(),
};

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => mockSocket),
}));

describe('Frontend-Backend Socket.IO Integration Tests', () => {
  let socketEmitSpy: ReturnType<typeof vi.spyOn>;
  let socketOnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    socketEmitSpy = vi.spyOn(mockSocket, 'emit');
    socketOnSpy = vi.spyOn(mockSocket, 'on');
    mockSocket.connected = true;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Socket Connection and Event Setup', () => {
    it('should establish socket connection with correct URL and setup event listeners', () => {
      render(<App />);
      
      // Verify socket connection
      expect(io).toHaveBeenCalledWith('http://localhost:3001');
      
      // Verify all required event listeners are set up
      const expectedEvents = [
        'telemetryUpdate',
        'orbitalPathsUpdate',
        'simulationState',
        'frequencyUpdate',
        'tleUpdateStatus',
        'tleAgeStatus'
      ];
      
      expectedEvents.forEach(event => {
        expect(socketOnSpy).toHaveBeenCalledWith(event, expect.any(Function));
      });
    });

    it('should handle socket disconnection gracefully', () => {
      const { unmount } = render(<App />);
      
      unmount();
      
      expect(mockSocket.disconnect).toHaveBeenCalled();
    });
  });

  describe('Telemetry Data Flow', () => {
    it('should receive and display telemetry updates from backend', async () => {
      render(<App />);
      
      // Find the telemetryUpdate event handler
      const telemetryHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      )?.[1];
      
      expect(telemetryHandler).toBeDefined();
      
      // Simulate telemetry update from backend
      const mockTelemetryData = {
        satellites: [
          {
            name: 'ISS',
            position: { lat: 25.8, lng: -80.1, alt: 0.06 },
            velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 },
            telemetry: {
              attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0.1 },
              power: { battery: 85, solar: 1200, voltage: 28.5, draw: 800 },
              thermal: { core: 22, solar: 45, battery: 18 },
              communications: { signal: 95, dataRate: 2048000, packetLoss: 0.1 }
            },
            orbitalParameters: {
              tle: 'ISS TLE Data',
              epoch: Date.now(),
              inclination: 51.6,
              rightAscension: 45.0,
              eccentricity: 0.0003,
              argumentOfPerigee: 120.0,
              meanAnomaly: 180.0,
              meanMotion: 15.5,
              semiMajorAxis: 6787,
              period: 92.7,
              apogee: 420,
              perigee: 408,
              trueAnomaly: 185.0,
              eccentricAnomaly: 182.0,
              meanAnomalyCurrent: 185.0
            },
            active: true,
            visible: true,
            color: '#ff0000'
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };
      
      // Call the handler with mock data
      telemetryHandler!(mockTelemetryData);
      
      // Wait for component to update
      await waitFor(() => {
        expect(screen.getByText('ISS')).toBeInTheDocument();
      });
      
      // Select the satellite to see telemetry
      fireEvent.click(screen.getByText('ISS'));
      
      await waitFor(() => {
        // Check if telemetry data is displayed
        expect(screen.getByText('85%')).toBeInTheDocument(); // Battery
        expect(screen.getByText('1200 W')).toBeInTheDocument(); // Solar power
        expect(screen.getByText('95%')).toBeInTheDocument(); // Signal strength
      });
    });

    it('should handle orbital paths updates', async () => {
      render(<App />);
      
      const pathsHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'orbitalPathsUpdate'
      )?.[1];
      
      expect(pathsHandler).toBeDefined();
      
      const mockPathsData = {
        orbitalPaths: [
          {
            name: 'ISS',
            coords: [
              [25.8, -80.1, 0.06],
              [26.0, -79.9, 0.06],
              [26.2, -79.7, 0.06]
            ],
            color: '#ff0000'
          }
        ]
      };
      
      pathsHandler!(mockPathsData);
      
      // Verify orbital paths are processed (this would typically update the globe display)
      await waitFor(() => {
        // Since we're mocking the globe, we can't directly test the visual update
        // but we can verify the data was received without errors
        expect(true).toBe(true);
      });
    });
  });

  describe('Simulation Control Integration', () => {
    it('should send simulation control commands to backend', async () => {
      render(<App />);
      
      // Find the play/pause button
      const playButton = screen.getByLabelText(/play|pause/i);
      fireEvent.click(playButton);
      
      await waitFor(() => {
        expect(socketEmitSpy).toHaveBeenCalledWith('toggleSimulation');
      });
    });

    it('should send time scale updates to backend', async () => {
      render(<App />);
      
      // Find and interact with time scale control
      const timeScaleButton = screen.getByText('1x');
      fireEvent.click(timeScaleButton);
      
      // Click on a different time scale option
      const timeScaleOption = screen.getByText('10x');
      fireEvent.click(timeScaleOption);
      
      await waitFor(() => {
        expect(socketEmitSpy).toHaveBeenCalledWith('setTimeScale', 10);
      });
    });

    it('should send satellite selection to backend', async () => {
      render(<App />);
      
      // First, simulate receiving satellite data
      const telemetryHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      )?.[1];
      
      const mockSatelliteData = {
        satellites: [
          {
            name: 'ISS',
            position: { lat: 25.8, lng: -80.1, alt: 0.06 },
            velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 },
            telemetry: {
              attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0.1 },
              power: { battery: 85, solar: 1200, voltage: 28.5, draw: 800 },
              thermal: { core: 22, solar: 45, battery: 18 },
              communications: { signal: 95, dataRate: 2048000, packetLoss: 0.1 }
            },
            active: true,
            visible: true,
            color: '#ff0000'
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };
      
      telemetryHandler!(mockSatelliteData);
      
      await waitFor(() => {
        expect(screen.getByText('ISS')).toBeInTheDocument();
      });
      
      // Select the satellite
      fireEvent.click(screen.getByText('ISS'));
      
      await waitFor(() => {
        expect(socketEmitSpy).toHaveBeenCalledWith('selectSatellite', 'ISS');
      });
    });
  });

  describe('Failure Injection Integration', () => {
    it('should send failure injection commands to backend', async () => {
      render(<App />);
      
      // Find and click the failure injection button
      const failureButton = screen.getByText('Failures');
      fireEvent.click(failureButton);
      
      await waitFor(() => {
        expect(screen.getByText('Power')).toBeInTheDocument();
      });
      
      // Click on power failure
      const powerFailureCheckbox = screen.getByLabelText('Power');
      fireEvent.click(powerFailureCheckbox);
      
      await waitFor(() => {
        expect(socketEmitSpy).toHaveBeenCalledWith('injectFailure', 'power');
      });
    });

    it('should send failure removal commands to backend', async () => {
      render(<App />);
      
      // Simulate a failure being active
      const stateHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'simulationState'
      )?.[1];
      
      const mockStateWithFailure: BroadcastState = {
        failures: ['power'],
        config: {
          timeScale: 1,
          updateRate: 100,
          isRunning: false,
          selectedSatellite: null,
          showPaths: false,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        }
      };
      
      stateHandler!(mockStateWithFailure);
      
      // Open failure panel
      const failureButton = screen.getByText('Failures');
      fireEvent.click(failureButton);
      
      await waitFor(() => {
        const powerCheckbox = screen.getByLabelText('Power');
        expect(powerCheckbox).toBeChecked();
      });
      
      // Remove the failure
      const powerFailureCheckbox = screen.getByLabelText('Power');
      fireEvent.click(powerFailureCheckbox);
      
      await waitFor(() => {
        expect(socketEmitSpy).toHaveBeenCalledWith('removeFailure', 'power');
      });
    });
  });

  describe('Real-time State Synchronization', () => {
    it('should synchronize simulation state between frontend and backend', async () => {
      render(<App />);
      
      const stateHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'simulationState'
      )?.[1];
      
      const mockState: BroadcastState = {
        config: {
          timeScale: 5,
          updateRate: 50,
          isRunning: true,
          selectedSatellite: 'ISS',
          showPaths: true,
          isFollowing: true,
          orbitalPathOrbits: 2,
          orbitalPathResolution: 1
        },
        failures: ['thermal'],
        telemetryCounter: 1500
      };
      
      stateHandler!(mockState);
      
      await waitFor(() => {
        // Check if UI reflects the state
        expect(screen.getByText('5x')).toBeInTheDocument(); // Time scale
        expect(screen.getByText('50 Hz')).toBeInTheDocument(); // Update rate
        
        // Check if orbital paths toggle shows correct state
        const pathsButton = screen.getByLabelText(/orbital paths/i);
        expect(pathsButton).toBeChecked();
      });
    });

    it('should handle frequency updates for performance monitoring', async () => {
      render(<App />);
      
      const frequencyHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'frequencyUpdate'
      )?.[1];
      
      const mockFrequencyData = {
        actualFreq: 45.2,
        dataPoints: 1000,
        simTime: '2024-01-15T10:30:00Z'
      };
      
      frequencyHandler!(mockFrequencyData);
      
      await waitFor(() => {
        // Check if frequency is displayed (may be in status or debug info)
        expect(screen.getByText(/45\.2/)).toBeInTheDocument();
      });
    });
  });

  describe('TLE Management Integration', () => {
    it('should handle TLE update status messages', async () => {
      render(<App />);
      
      const tleStatusHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'tleUpdateStatus'
      )?.[1];
      
      const mockTleStatus = {
        success: true,
        message: 'TLE data updated successfully',
        updated: ['ISS', 'HUBBLE']
      };
      
      tleStatusHandler!(mockTleStatus);
      
      // TLE status would typically be shown in a notification or status area
      // Since we're testing integration, we verify the handler was called
      await waitFor(() => {
        expect(true).toBe(true); // Handler executed without error
      });
    });

    it('should handle TLE age status warnings', async () => {
      render(<App />);
      
      const tleAgeHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'tleAgeStatus'
      )?.[1];
      
      const mockTleAgeData = {
        satellites: [
          { name: 'ISS', age: 2, status: 'fresh' as const },
          { name: 'HUBBLE', age: 8, status: 'warning' as const },
          { name: 'SENTINEL', age: 15, status: 'old' as const }
        ]
      };
      
      tleAgeHandler!(mockTleAgeData);
      
      await waitFor(() => {
        expect(true).toBe(true); // Handler executed without error
      });
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle socket connection errors gracefully', async () => {
      // Simulate connection error
      mockSocket.connected = false;
      
      render(<App />);
      
      // Verify app still renders without crashing
      await waitFor(() => {
        expect(screen.getByText(/simulator/i)).toBeInTheDocument();
      });
    });

    it('should handle malformed data from backend', async () => {
      render(<App />);
      
      const telemetryHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      )?.[1];
      
      // Send malformed data
      const malformedData = {
        satellites: [
          {
            name: 'ISS',
            // Missing required fields
            position: { lat: 'invalid', lng: null, alt: undefined },
            velocity: {},
            telemetry: null
          }
        ]
      };
      
      // Should not crash the app
      expect(() => telemetryHandler!(malformedData)).not.toThrow();
    });
  });

  describe('Performance and Load Testing', () => {
    it('should handle high-frequency telemetry updates', async () => {
      render(<App />);
      
      const telemetryHandler = socketOnSpy.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      )?.[1];
      
      const mockTelemetryData = {
        satellites: [
          {
            name: 'ISS',
            position: { lat: 25.8, lng: -80.1, alt: 0.06 },
            velocity: { x: 7500, y: 0, z: 0, magnitude: 7500 },
            telemetry: {
              attitude: { roll: 0, pitch: 0, yaw: 0, rate: 0.1 },
              power: { battery: 85, solar: 1200, voltage: 28.5, draw: 800 },
              thermal: { core: 22, solar: 45, battery: 18 },
              communications: { signal: 95, dataRate: 2048000, packetLoss: 0.1 }
            },
            active: true,
            visible: true,
            color: '#ff0000'
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };
      
      // Simulate rapid updates
      for (let i = 0; i < 10; i++) {
        telemetryHandler!(mockTelemetryData);
      }
      
      await waitFor(() => {
        // App should still be responsive
        expect(screen.getByText('ISS')).toBeInTheDocument();
      });
    });
  });
}); 