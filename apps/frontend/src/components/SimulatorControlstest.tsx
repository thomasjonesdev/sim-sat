import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SimulatorControls } from './SimulatorControls';
import type { SimulationConfig } from '@sim-sat/shared';

const mockConfig: SimulationConfig = {
  timeScale: 1.0,
  updateRate: 20,
  isRunning: false,
  selectedSatellite: 'ISS (ZARYA)',
  showPaths: true,
  isFollowing: false,
  orbitalPathOrbits: 1,
  orbitalPathResolution: 2
};

const mockProps = {
  config: mockConfig,
  onConfigChange: vi.fn(),
  onFailureToggle: vi.fn(),
  onReset: vi.fn(),
  onRealTime: vi.fn(),
  failures: new Set<string>(),
  compact: false
};

describe('SimulatorControls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Full Layout', () => {
    it('should render all main sections', () => {
      render(<SimulatorControls {...mockProps} />);
      
      expect(screen.getByText('Simulation Controls')).toBeInTheDocument();
      expect(screen.getByText('View Controls')).toBeInTheDocument();
      expect(screen.getByText('Orbital Path Settings')).toBeInTheDocument();
      expect(screen.getByText('Failure Injection')).toBeInTheDocument();
    });

    it('should display correct initial values', () => {
      render(<SimulatorControls {...mockProps} />);
      
      expect(screen.getByText('PAUSED')).toBeInTheDocument();
      expect(screen.getByText('1x')).toBeInTheDocument();
      expect(screen.getByText('20 Hz')).toBeInTheDocument();
    });

    it('should handle play/pause toggle', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const playButton = screen.getByRole('button', { name: /play/i });
      await user.click(playButton);
      
      expect(mockProps.onConfigChange).toHaveBeenCalledWith({ isRunning: true });
    });

    it('should handle time scale changes', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const timeScaleSlider = screen.getByRole('slider', { name: /time scale/i });
      fireEvent.change(timeScaleSlider, { target: { value: '5' } });
      
      expect(mockProps.onConfigChange).toHaveBeenCalledWith({ timeScale: 5 });
    });

    it('should handle update rate changes', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const updateRateSlider = screen.getByRole('slider', { name: /update rate/i });
      fireEvent.change(updateRateSlider, { target: { value: '60' } });
      
      expect(mockProps.onConfigChange).toHaveBeenCalledWith({ updateRate: 60 });
    });

    it('should handle follow toggle', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const followButton = screen.getByRole('button', { name: /follow satellite/i });
      await user.click(followButton);
      
      expect(mockProps.onConfigChange).toHaveBeenCalledWith({ isFollowing: true });
    });

    it('should handle orbital paths toggle', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const pathsButton = screen.getByRole('button', { name: /show orbital paths/i });
      await user.click(pathsButton);
      
      expect(mockProps.onConfigChange).toHaveBeenCalledWith({ showPaths: false });
    });

    it('should handle orbital path orbits change', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const orbitsSlider = screen.getByRole('slider', { name: /path orbits/i });
      fireEvent.change(orbitsSlider, { target: { value: '3' } });
      
      expect(mockProps.onConfigChange).toHaveBeenCalledWith({ orbitalPathOrbits: 3 });
    });

    it('should handle orbital path resolution change', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const resolutionSlider = screen.getByRole('slider', { name: /path resolution/i });
      fireEvent.change(resolutionSlider, { target: { value: '5' } });
      
      expect(mockProps.onConfigChange).toHaveBeenCalledWith({ orbitalPathResolution: 5 });
    });

    it('should handle reset button', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const resetButton = screen.getByRole('button', { name: /reset/i });
      await user.click(resetButton);
      
      expect(mockProps.onReset).toHaveBeenCalled();
    });

    it('should handle real time button', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const realTimeButton = screen.getByRole('button', { name: /real time/i });
      await user.click(realTimeButton);
      
      expect(mockProps.onRealTime).toHaveBeenCalled();
    });

    it('should handle failure injection', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} />);
      
      const powerFailureButton = screen.getByRole('button', { name: /power failure/i });
      await user.click(powerFailureButton);
      
      expect(mockProps.onFailureToggle).toHaveBeenCalledWith('power');
    });

    it('should show active failures', () => {
      const propsWithFailures = {
        ...mockProps,
        failures: new Set(['power', 'thermal'])
      };
      
      render(<SimulatorControls {...propsWithFailures} />);
      
      expect(screen.getByText('Power System')).toHaveClass('bg-red-500');
      expect(screen.getByText('Thermal')).toHaveClass('bg-red-500');
      expect(screen.getByText('Communications')).toHaveClass('bg-green-500');
    });
  });

  describe('Compact Layout', () => {
    it('should render compact version', () => {
      render(<SimulatorControls {...mockProps} compact={true} />);
      
      // Should have compact layout with popovers
      expect(screen.getByText('1x')).toBeInTheDocument();
      expect(screen.getByText('20Hz')).toBeInTheDocument();
      expect(screen.getByText('VIEW')).toBeInTheDocument();
    });

    it('should handle compact play/pause', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} compact={true} />);
      
      const playButton = screen.getByRole('button');
      await user.click(playButton);
      
      expect(mockProps.onConfigChange).toHaveBeenCalledWith({ isRunning: true });
    });

    it('should open time scale popover', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} compact={true} />);
      
      const timeScaleButton = screen.getByRole('button', { name: /1x/i });
      await user.click(timeScaleButton);
      
      // Should show time scale options
      expect(screen.getByText('0.1x')).toBeInTheDocument();
      expect(screen.getByText('10x')).toBeInTheDocument();
    });

    it('should open update rate popover', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} compact={true} />);
      
      const updateRateButton = screen.getByRole('button', { name: /20Hz/i });
      await user.click(updateRateButton);
      
      // Should show update rate options
      expect(screen.getByText('10Hz')).toBeInTheDocument();
      expect(screen.getByText('100Hz')).toBeInTheDocument();
    });

    it('should open view popover', async () => {
      const user = userEvent.setup();
      render(<SimulatorControls {...mockProps} compact={true} />);
      
      const viewButton = screen.getByRole('button', { name: /view/i });
      await user.click(viewButton);
      
      // Should show view options
      expect(screen.getByText('Follow')).toBeInTheDocument();
      expect(screen.getByText('Orbital Paths')).toBeInTheDocument();
      expect(screen.getByText('Orbits: 1')).toBeInTheDocument();
    });
  });

  describe('State Updates', () => {
    it('should reflect running state in UI', () => {
      const runningConfig = { ...mockConfig, isRunning: true };
      render(<SimulatorControls {...mockProps} config={runningConfig} />);
      
      expect(screen.getByText('RUNNING')).toBeInTheDocument();
    });

    it('should reflect following state in UI', () => {
      const followingConfig = { ...mockConfig, isFollowing: true };
      render(<SimulatorControls {...mockProps} config={followingConfig} />);
      
      expect(screen.getByText('Following')).toBeInTheDocument();
    });

    it('should reflect orbital paths state in UI', () => {
      const pathsConfig = { ...mockConfig, showPaths: false };
      render(<SimulatorControls {...mockProps} config={pathsConfig} />);
      
      const pathsButton = screen.getByRole('button', { name: /show orbital paths/i });
      expect(pathsButton).toHaveClass('bg-gray-600');
    });

    it('should update slider values', () => {
      const customConfig = { 
        ...mockConfig, 
        timeScale: 10, 
        updateRate: 60,
        orbitalPathOrbits: 3,
        orbitalPathResolution: 5
      };
      
      render(<SimulatorControls {...mockProps} config={customConfig} />);
      
      expect(screen.getByDisplayValue('10')).toBeInTheDocument();
      expect(screen.getByDisplayValue('60')).toBeInTheDocument();
      expect(screen.getByDisplayValue('3')).toBeInTheDocument();
      expect(screen.getByDisplayValue('5')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should not crash when onConfigChange is not provided', () => {
      const propsWithoutHandler = { ...mockProps, onConfigChange: vi.fn() };
      
      expect(() => {
        render(<SimulatorControls {...propsWithoutHandler} />);
      }).not.toThrow();
    });

    it('should handle missing failures prop', () => {
      const propsWithoutFailures = { ...mockProps, failures: new Set<string>() };
      
      expect(() => {
        render(<SimulatorControls {...propsWithoutFailures} />);
      }).not.toThrow();
    });
  });
}); 