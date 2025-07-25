import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';

// Mock the charts module
vi.mock('../../charts', () => ({
  Sparkline: ({ data, color, width, height }: any) => (
    <div 
      data-testid="sparkline"
      data-color={color}
      data-width={width}
      data-height={height}
      data-points={data.length}
    >
      Sparkline: {data.length} points
    </div>
  )
}));

// Mock Tabler icons
vi.mock('@tabler/icons-react', () => ({
  IconBattery: () => <div data-testid="icon-battery">Battery</div>,
  IconPlayerPause: () => <div data-testid="icon-pause">Pause</div>,
  IconPlayerPlay: () => <div data-testid="icon-play">Play</div>,
  IconTrash: () => <div data-testid="icon-trash">Trash</div>
}));

import { TelemetryControls } from '../components/TelemetryControls';
import { TelemetryMetric } from '../components/TelemetryMetric';
import { TelemetrySystemCard } from '../components/TelemetrySystemCard';
import { IconBattery } from '@tabler/icons-react';

describe('TelemetryPanel Components', () => {
  describe('TelemetryControls', () => {
    const defaultProps = {
      satelliteName: 'Test Satellite',
      dataPointsCount: 42,
      isRecording: true,
      onToggleRecording: vi.fn(),
      onClearHistory: vi.fn()
    };

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('renders satellite name and data points count', () => {
      render(<TelemetryControls {...defaultProps} />);
      
      expect(screen.getByText('TELEMETRY CONTROLS')).toBeInTheDocument();
      expect(screen.getByText('Test Satellite • 42 points')).toBeInTheDocument();
    });

    it('shows pause icon when recording', () => {
      render(<TelemetryControls {...defaultProps} />);
      
      expect(screen.getByTestId('icon-pause')).toBeInTheDocument();
      expect(screen.queryByTestId('icon-play')).not.toBeInTheDocument();
    });

    it('shows play icon when not recording', () => {
      render(<TelemetryControls {...defaultProps} isRecording={false} />);
      
      expect(screen.getByTestId('icon-play')).toBeInTheDocument();
      expect(screen.queryByTestId('icon-pause')).not.toBeInTheDocument();
    });

    it('calls onToggleRecording when toggle button is clicked', async () => {
      const user = userEvent.setup();
      render(<TelemetryControls {...defaultProps} />);
      
      const toggleButton = screen.getByLabelText('Pause recording');
      await user.click(toggleButton);
      
      expect(defaultProps.onToggleRecording).toHaveBeenCalledTimes(1);
    });

    it('calls onClearHistory when clear button is clicked', async () => {
      const user = userEvent.setup();
      render(<TelemetryControls {...defaultProps} />);
      
      const clearButton = screen.getByLabelText('Clear telemetry history');
      await user.click(clearButton);
      
      expect(defaultProps.onClearHistory).toHaveBeenCalledTimes(1);
    });

    it('uses TelemetryPanel styling with border-b', () => {
      const { container } = render(<TelemetryControls {...defaultProps} />);
      
      const cardContainer = container.firstChild;
      expect(cardContainer).toHaveClass('border-b', 'border-border', 'p-3');
    });
  });

  describe('TelemetryMetric', () => {
    const defaultProps = {
      label: 'Battery',
      value: '85.0%',
      data: [80, 82, 85, 84, 85],
      color: '#a4d4a2'
    };

    it('renders label and value correctly', () => {
      render(<TelemetryMetric {...defaultProps} />);
      
      expect(screen.getByText('Battery')).toBeInTheDocument();
      expect(screen.getByText('85.0%')).toBeInTheDocument();
    });

    it('renders sparkline with correct props', () => {
      render(<TelemetryMetric {...defaultProps} />);
      
      const sparkline = screen.getByTestId('sparkline');
      expect(sparkline).toBeInTheDocument();
      expect(sparkline).toHaveAttribute('data-color', '#a4d4a2');
      expect(sparkline).toHaveAttribute('data-width', '120');
      expect(sparkline).toHaveAttribute('data-height', '30');
      expect(sparkline).toHaveAttribute('data-points', '5');
    });

    it('uses custom sparkline dimensions when provided', () => {
      render(
        <TelemetryMetric 
          {...defaultProps} 
          sparklineWidth={200} 
          sparklineHeight={50} 
        />
      );
      
      const sparkline = screen.getByTestId('sparkline');
      expect(sparkline).toHaveAttribute('data-width', '200');
      expect(sparkline).toHaveAttribute('data-height', '50');
    });

    it('applies custom className', () => {
      const { container } = render(
        <TelemetryMetric {...defaultProps} className="custom-class" />
      );
      
      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('TelemetrySystemCard', () => {
    const defaultProps = {
      title: 'POWER SYSTEM',
      icon: <IconBattery />,
      children: <div>Test Content</div>
    };

    it('renders title and icon', () => {
      render(<TelemetrySystemCard {...defaultProps} />);
      
      expect(screen.getByText('POWER SYSTEM')).toBeInTheDocument();
      expect(screen.getByTestId('icon-battery')).toBeInTheDocument();
    });

    it('renders children content', () => {
      render(<TelemetrySystemCard {...defaultProps} />);
      
      expect(screen.getByText('Test Content')).toBeInTheDocument();
    });

    it('uses TelemetryPanel styling with border-b', () => {
      const { container } = render(<TelemetrySystemCard {...defaultProps} />);
      
      const cardContainer = container.firstChild;
      expect(cardContainer).toHaveClass('border-b', 'border-border', 'p-3');
    });

    it('applies custom className', () => {
      const { container } = render(
        <TelemetrySystemCard {...defaultProps} className="custom-card" />
      );
      
      expect(container.firstChild).toHaveClass('custom-card');
    });

    it('has correct header structure', () => {
      render(<TelemetrySystemCard {...defaultProps} />);
      
      const title = screen.getByText('POWER SYSTEM');
      expect(title).toHaveClass('text-xs', 'font-medium', 'text-foreground', 'flex', 'items-center', 'px-3');
    });

    it('has correct content structure', () => {
      render(<TelemetrySystemCard {...defaultProps} />);
      
      const contentDiv = screen.getByText('Test Content').parentElement;
      expect(contentDiv).toHaveClass('space-y-3', 'px-3', 'pt-2');
    });
  });
}); 