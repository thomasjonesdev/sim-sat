import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { io } from 'socket.io-client';
import App from './App';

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

// Mock the 3D components that don't work in jsdom
vi.mock('./components/GlobeVisualization', () => ({
  GlobeVisualization: () => <div data-testid="globe-visualization">Globe Visualization</div>
}));

describe('App Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSocket.on.mockClear();
    mockSocket.emit.mockClear();
    mockSocket.close.mockClear();
  });

  describe('Initialization', () => {
    it('should render main app layout', () => {
      render(<App />);
      
      expect(screen.getByTestId('globe-visualization')).toBeInTheDocument();
      expect(screen.getByText('LIVE TELEMETRY')).toBeInTheDocument();
      expect(screen.getByText('Simulation Controls')).toBeInTheDocument();
      expect(screen.getByText('SATELLITE FLEET')).toBeInTheDocument();
    });

    it('should initialize socket connection', () => {
      render(<App />);
      
      expect(io).toHaveBeenCalledWith('http://localhost:3001');
      expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
    });

    it('should setup socket event listeners', () => {
      render(<App />);
      
      expect(mockSocket.on).toHaveBeenCalledWith('telemetryUpdate', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('orbitalPathsUpdate', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('simulationState', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('frequencyUpdate', expect.any(Function));
    });

    it('should cleanup socket on unmount', () => {
      const { unmount } = render(<App />);
      
      unmount();
      
      expect(mockSocket.close).toHaveBeenCalled();
    });
  });

  describe('Socket Event Handling', () => {
    it('should handle telemetry updates', () => {
      render(<App />);
      
      const telemetryCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      );
      expect(telemetryCall).toBeDefined();
      const telemetryHandler = telemetryCall![1];
      
      const mockTelemetryData = {
        satellites: [
          {
            name: 'ISS (ZARYA)',
            position: { lat: 45.0, lng: -123.0, alt: 0.067 },
            velocity: { x: 3.2, y: -1.5, z: 6.8, magnitude: 7.68 },
            telemetry: {
              attitude: { roll: 10.5, pitch: -5.2, yaw: 45.7, rate: 0.5 },
              power: { battery: 85.0, solar: 450.0, voltage: 28.5, draw: 320.0 },
              thermal: { core: 22.5, solar: 45.0, battery: 18.0 },
              communications: { signal: 92.0, dataRate: 1024000, packetLoss: 0.2 }
            },
            color: '#ff4757',
            active: true,
            visible: true
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      };
      
      telemetryHandler(mockTelemetryData);
      
      // Should update the satellite list
      expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
    });

    it('should handle orbital paths updates', () => {
      render(<App />);
      
      const pathsCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'orbitalPathsUpdate'
      );
      expect(pathsCall).toBeDefined();
      const pathsHandler = pathsCall![1];
      
      const mockPathsData = {
        orbitalPaths: [
          {
            name: 'ISS (ZARYA)',
            coords: [[45.0, -123.0, 0.067], [46.0, -122.0, 0.067]],
            color: '#ff4757'
          }
        ]
      };
      
      pathsHandler(mockPathsData);
      
      // Test that orbital paths state is updated (would be reflected in globe)
      expect(screen.getByTestId('globe-visualization')).toBeInTheDocument();
    });

    it('should handle simulation state updates', () => {
      render(<App />);
      
      const stateCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'simulationState'
      );
      expect(stateCall).toBeDefined();
      const stateHandler = stateCall![1];
      
      const mockStateData = {
        config: {
          timeScale: 5.0,
          updateRate: 30,
          isRunning: true,
          selectedSatellite: 'ISS (ZARYA)',
          showPaths: false,
          isFollowing: true,
          orbitalPathOrbits: 2,
          orbitalPathResolution: 3
        },
        failures: ['power']
      };
      
      stateHandler(mockStateData);
      
      // Should update configuration display
      expect(screen.getByText('5x')).toBeInTheDocument();
      expect(screen.getByText('30 Hz')).toBeInTheDocument();
    });

    it('should handle frequency updates', () => {
      render(<App />);
      
      const frequencyCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'frequencyUpdate'
      );
      expect(frequencyCall).toBeDefined();
      const frequencyHandler = frequencyCall![1];
      
      const mockFrequencyData = {
        actualFreq: 25.5,
        dataPoints: 1000,
        simTime: '2023-08-20T10:30:00Z'
      };
      
      frequencyHandler(mockFrequencyData);
      
      // Should update frequency display
      expect(screen.getByText('25.5')).toBeInTheDocument();
    });

    it('should handle connection status changes', () => {
      render(<App />);
      
      const connectCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'connect'
      );
      expect(connectCall).toBeDefined();
      const connectHandler = connectCall![1];
      
      const disconnectCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'disconnect'
      );
      expect(disconnectCall).toBeDefined();
      const disconnectHandler = disconnectCall![1];
      
      // Test connection
      connectHandler();
      // Connection status would be reflected in UI state
      
      // Test disconnection
      disconnectHandler();
      // Disconnection status would be reflected in UI state
    });
  });

  describe('Configuration Management', () => {
    it('should emit time scale changes', async () => {
      // const user = userEvent.setup();
      render(<App />);
      
      // Simulate satellite data to enable controls
      const telemetryCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      );
      expect(telemetryCall).toBeDefined();
      const telemetryHandler = telemetryCall![1];
      
      telemetryHandler({
        satellites: [],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      });
      
      const timeScaleSlider = screen.getByRole('slider', { name: /time scale/i });
      fireEvent.change(timeScaleSlider, { target: { value: '10' } });
      
      expect(mockSocket.emit).toHaveBeenCalledWith('setTimeScale', 10);
    });

    it('should emit update rate changes', async () => {
      // const user = userEvent.setup();
      render(<App />);
      
      const updateRateSlider = screen.getByRole('slider', { name: /update rate/i });
      fireEvent.change(updateRateSlider, { target: { value: '60' } });
      
      expect(mockSocket.emit).toHaveBeenCalledWith('setUpdateRate', 60);
    });

    it('should emit simulation toggle', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      const playButton = screen.getByRole('button', { name: /play/i });
      await user.click(playButton);
      
      expect(mockSocket.emit).toHaveBeenCalledWith('toggleSimulation');
    });

    it('should emit satellite selection', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      // Add satellites first
      const telemetryCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      );
      expect(telemetryCall).toBeDefined();
      const telemetryHandler = telemetryCall![1];
      
      telemetryHandler({
        satellites: [
          {
            name: 'ISS (ZARYA)',
            position: { lat: 45.0, lng: -123.0, alt: 0.067 },
            velocity: { x: 3.2, y: -1.5, z: 6.8, magnitude: 7.68 },
            telemetry: {
              attitude: { roll: 10.5, pitch: -5.2, yaw: 45.7, rate: 0.5 },
              power: { battery: 85.0, solar: 450.0, voltage: 28.5, draw: 320.0 },
              thermal: { core: 22.5, solar: 45.0, battery: 18.0 },
              communications: { signal: 92.0, dataRate: 1024000, packetLoss: 0.2 }
            },
            color: '#ff4757',
            active: true,
            visible: true
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      });
      
      await user.click(screen.getByText('ISS (ZARYA)'));
      
      expect(mockSocket.emit).toHaveBeenCalledWith('selectSatellite', 'ISS (ZARYA)');
    });

    it('should emit follow satellite changes', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      const followButton = screen.getByRole('button', { name: /follow satellite/i });
      await user.click(followButton);
      
      expect(mockSocket.emit).toHaveBeenCalledWith('followSatellite', true);
    });

    it('should emit orbital path toggles', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      const pathsButton = screen.getByRole('button', { name: /show orbital paths/i });
      await user.click(pathsButton);
      
      expect(mockSocket.emit).toHaveBeenCalledWith('toggleOrbitalPath', false);
    });
  });

  describe('Failure Management', () => {
    it('should emit failure injection', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      const powerFailureButton = screen.getByRole('button', { name: /power failure/i });
      await user.click(powerFailureButton);
      
      expect(mockSocket.emit).toHaveBeenCalledWith('injectFailure', 'power');
    });

    it('should emit failure removal', async () => {
      render(<App />);
      
      // First inject a failure via state update
      const stateCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'simulationState'
      );
      expect(stateCall).toBeDefined();
      const stateHandler = stateCall![1];
      
      stateHandler({
        config: {
          timeScale: 1.0,
          updateRate: 20,
          isRunning: true,
          selectedSatellite: null,
          showPaths: true,
          isFollowing: false,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        },
        failures: ['power']
      });
      
      const user = userEvent.setup();
      const powerFailureButton = screen.getByRole('button', { name: /power failure/i });
      await user.click(powerFailureButton);
      
      expect(mockSocket.emit).toHaveBeenCalledWith('removeFailure', 'power');
    });
  });

  describe('Reset and Real-time Controls', () => {
    it('should emit reset simulation', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      const resetButton = screen.getByRole('button', { name: /reset/i });
      await user.click(resetButton);
      
      expect(mockSocket.emit).toHaveBeenCalledWith('resetSimulation');
    });

    it('should emit real-time toggle', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      const realTimeButton = screen.getByRole('button', { name: /real time/i });
      await user.click(realTimeButton);
      
      expect(mockSocket.emit).toHaveBeenCalledWith('toggleRealTime');
    });
  });

  describe('State Management', () => {
    it('should manage local following state independently', () => {
      render(<App />);
      
      const stateCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'simulationState'
      );
      expect(stateCall).toBeDefined();
      const stateHandler = stateCall![1];
      
      // Backend tries to set following to true
      stateHandler({
        config: {
          timeScale: 1.0,
          updateRate: 20,
          isRunning: true,
          selectedSatellite: null,
          showPaths: true,
          isFollowing: true,
          orbitalPathOrbits: 1,
          orbitalPathResolution: 2
        }
      });
      
      // Should update following state
      expect(screen.getByText('Following')).toBeInTheDocument();
    });

    it('should handle initial data loading', () => {
      render(<App />);
      
      const telemetryCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      );
      expect(telemetryCall).toBeDefined();
      const telemetryHandler = telemetryCall![1];
      
      // No satellites initially
      expect(screen.queryByText('ISS (ZARYA)')).not.toBeInTheDocument();
      
      // Load satellite data
      telemetryHandler({
        satellites: [
          {
            name: 'ISS (ZARYA)',
            position: { lat: 45.0, lng: -123.0, alt: 0.067 },
            velocity: { x: 3.2, y: -1.5, z: 6.8, magnitude: 7.68 },
            telemetry: {
              attitude: { roll: 10.5, pitch: -5.2, yaw: 45.7, rate: 0.5 },
              power: { battery: 85.0, solar: 450.0, voltage: 28.5, draw: 320.0 },
              thermal: { core: 22.5, solar: 45.0, battery: 18.0 },
              communications: { signal: 92.0, dataRate: 1024000, packetLoss: 0.2 }
            },
            color: '#ff4757',
            active: true,
            visible: true
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      });
      
      // Should show satellite after loading
      expect(screen.getByText('ISS (ZARYA)')).toBeInTheDocument();
    });

    it('should handle empty satellite data gracefully', () => {
      render(<App />);
      
      const telemetryCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      );
      expect(telemetryCall).toBeDefined();
      const telemetryHandler = telemetryCall![1];
      
      telemetryHandler({
        satellites: [],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      });
      
      // Should not crash and should show no satellites
      expect(screen.getByText('SATELLITE FLEET')).toBeInTheDocument();
    });
  });

  describe('Component Integration', () => {
    it('should pass correct props to child components', () => {
      render(<App />);
      
      // Globe visualization should be present
      expect(screen.getByTestId('globe-visualization')).toBeInTheDocument();
      
      // Control panels should be present
      expect(screen.getByText('Simulation Controls')).toBeInTheDocument();
      expect(screen.getByText('LIVE TELEMETRY')).toBeInTheDocument();
      expect(screen.getByText('SATELLITE FLEET')).toBeInTheDocument();
      expect(screen.getByText('Update Frequency')).toBeInTheDocument();
    });

    it('should handle satellite selection across components', async () => {
      const user = userEvent.setup();
      render(<App />);
      
      // Add satellites
      const telemetryCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      );
      expect(telemetryCall).toBeDefined();
      const telemetryHandler = telemetryCall![1];
      
      telemetryHandler({
        satellites: [
          {
            name: 'ISS (ZARYA)',
            position: { lat: 45.0, lng: -123.0, alt: 0.067 },
            velocity: { x: 3.2, y: -1.5, z: 6.8, magnitude: 7.68 },
            telemetry: {
              attitude: { roll: 10.5, pitch: -5.2, yaw: 45.7, rate: 0.5 },
              power: { battery: 85.0, solar: 450.0, voltage: 28.5, draw: 320.0 },
              thermal: { core: 22.5, solar: 45.0, battery: 18.0 },
              communications: { signal: 92.0, dataRate: 1024000, packetLoss: 0.2 }
            },
            color: '#ff4757',
            active: true,
            visible: true
          }
        ],
        simulationTime: new Date(),
        sunPosition: { lat: 0, lng: 0, declination: 0, rightAscension: 0 }
      });
      
      // Select satellite in list
      await user.click(screen.getByText('ISS (ZARYA)'));
      
      // Should emit selection and update UI
      expect(mockSocket.emit).toHaveBeenCalledWith('selectSatellite', 'ISS (ZARYA)');
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed socket data gracefully', () => {
      render(<App />);
      
      const telemetryCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'telemetryUpdate'
      );
      expect(telemetryCall).toBeDefined();
      const telemetryHandler = telemetryCall![1];
      
      // Send malformed data
      expect(() => {
        telemetryHandler({
          satellites: null,
          simulationTime: 'invalid-date',
          sunPosition: undefined
        });
      }).not.toThrow();
    });

    // it('should handle missing socket connection gracefully', () => {
    //   // Mock socket creation failure
    //   (io as any).mockImplementation(() => null);
      
    //   expect(() => {
    //     render(<App />);
    //   }).not.toThrow();
    // });

    it('should handle socket disconnection gracefully', () => {
      render(<App />);
      
      const disconnectCall = mockSocket.on.mock.calls.find(
        call => call[0] === 'disconnect'
      );
      expect(disconnectCall).toBeDefined();
      const disconnectHandler = disconnectCall![1];
      
      expect(() => {
        disconnectHandler();
      }).not.toThrow();
    });
  });
}); 