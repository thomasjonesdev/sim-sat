import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FrequencyDisplay, FrequencyData } from '../FrequencyDisplay';

// Mock the UI components
vi.mock('@/components/ui/card', () => ({
  Card: ({ children, className }: { children: React.ReactNode; className?: string }) => 
    <div data-testid="card" className={className}>{children}</div>,
  CardContent: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="card-content">{children}</div>,
  CardHeader: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="card-header">{children}</div>,
  CardTitle: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="card-title">{children}</div>
}));

vi.mock('@/components/ui/badge', () => ({
  Badge: ({ children, variant, className }: { children: React.ReactNode; variant?: string; className?: string }) => 
    <span data-testid="badge" data-variant={variant} className={className}>{children}</span>
}));

describe('FrequencyDisplay', () => {
  const defaultFrequencyData: FrequencyData = {
    actualFreq: 25.5,
    dataPoints: 1000,
    simTime: '2023-08-20T10:30:00Z'
  };

  it('should render frequency data correctly', () => {
    render(<FrequencyDisplay frequencyData={defaultFrequencyData} />);
    
    expect(screen.getByTestId('card-title')).toHaveTextContent('System Telemetry');
    expect(screen.getByText('25.5 Hz')).toBeInTheDocument();
    expect(screen.getByText('1,000')).toBeInTheDocument();
    expect(screen.getByText('2023-08-20T10:30:00Z')).toBeInTheDocument();
  });

  it('should display frequency rate label', () => {
    render(<FrequencyDisplay frequencyData={defaultFrequencyData} />);
    expect(screen.getByText('FREQ RATE')).toBeInTheDocument();
  });

  it('should display data points label', () => {
    render(<FrequencyDisplay frequencyData={defaultFrequencyData} />);
    expect(screen.getByText('DATA PTS')).toBeInTheDocument();
  });

  it('should display simulation time label', () => {
    render(<FrequencyDisplay frequencyData={defaultFrequencyData} />);
    expect(screen.getByText('SIM TIME')).toBeInTheDocument();
  });

  it('should format large data points with commas', () => {
    const largeDataPoints: FrequencyData = {
      actualFreq: 30.0,
      dataPoints: 1234567,
      simTime: '2023-08-20T10:30:00Z'
    };

    render(<FrequencyDisplay frequencyData={largeDataPoints} />);
    expect(screen.getByText('1,234,567')).toBeInTheDocument();
  });

  it('should handle decimal frequency values', () => {
    const decimalFreq: FrequencyData = {
      actualFreq: 15.75,
      dataPoints: 500,
      simTime: '2023-08-20T10:30:00Z'
    };

    render(<FrequencyDisplay frequencyData={decimalFreq} />);
    expect(screen.getByText('15.75 Hz')).toBeInTheDocument();
  });

  it('should handle zero values', () => {
    const zeroValues: FrequencyData = {
      actualFreq: 0,
      dataPoints: 0,
      simTime: 'N/A'
    };

    render(<FrequencyDisplay frequencyData={zeroValues} />);
    expect(screen.getByText('0 Hz')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  it('should use custom title when provided', () => {
    render(
      <FrequencyDisplay 
        frequencyData={defaultFrequencyData} 
        title="Custom Title" 
      />
    );
    expect(screen.getByTestId('card-title')).toHaveTextContent('Custom Title');
  });

  it('should hide status indicator when showStatusIndicator is false', () => {
    render(
      <FrequencyDisplay 
        frequencyData={defaultFrequencyData} 
        showStatusIndicator={false}
      />
    );
    // Status indicator should not be present
    const titleElement = screen.getByTestId('card-title');
    expect(titleElement.innerHTML).not.toContain('animate-pulse');
  });

  it('should apply custom className', () => {
    render(
      <FrequencyDisplay 
        frequencyData={defaultFrequencyData} 
        className="custom-class" 
      />
    );
    const card = screen.getByTestId('card');
    expect(card).toHaveClass('custom-class');
  });

  it('should render with correct default props', () => {
    render(<FrequencyDisplay frequencyData={defaultFrequencyData} />);
    
    // Should show default title
    expect(screen.getByTestId('card-title')).toHaveTextContent('System Telemetry');
    
    // Should show status indicator by default
    const titleElement = screen.getByTestId('card-title');
    expect(titleElement.innerHTML).toContain('animate-pulse');
  });
}); 