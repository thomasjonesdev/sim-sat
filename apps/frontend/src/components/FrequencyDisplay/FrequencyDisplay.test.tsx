import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FrequencyDisplay } from './FrequencyDisplay';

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
  const defaultFrequencyData = {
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
    const largeDataPoints = {
      actualFreq: 30.0,
      dataPoints: 1234567,
      simTime: '2023-08-20T10:30:00Z'
    };

    render(<FrequencyDisplay frequencyData={largeDataPoints} />);
    
    expect(screen.getByText('1,234,567')).toBeInTheDocument();
  });

  it('should handle decimal frequency values', () => {
    const decimalFreq = {
      actualFreq: 15.75,
      dataPoints: 500,
      simTime: '2023-08-20T10:30:00Z'
    };

    render(<FrequencyDisplay frequencyData={decimalFreq} />);
    
    expect(screen.getByText('15.75 Hz')).toBeInTheDocument();
  });

  it('should handle zero values', () => {
    const zeroValues = {
      actualFreq: 0,
      dataPoints: 0,
      simTime: 'N/A'
    };

    render(<FrequencyDisplay frequencyData={zeroValues} />);
    
    expect(screen.getByText('0 Hz')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  it('should render with correct CSS classes', () => {
    render(<FrequencyDisplay frequencyData={defaultFrequencyData} />);
    
    const card = screen.getByTestId('card');
    expect(card).toHaveClass('bg-card', 'border-border');
    
    const badges = screen.getAllByTestId('badge');
    badges.forEach(badge => {
      expect(badge).toHaveClass('border-border', 'text-foreground', 'font-mono');
    });
  });

  it('should show animated pulse indicator', () => {
    render(<FrequencyDisplay frequencyData={defaultFrequencyData} />);
    
    // The pulse indicator should be present in the title
    const titleElement = screen.getByTestId('card-title');
    expect(titleElement.innerHTML).toContain('animate-pulse');
  });
}); 