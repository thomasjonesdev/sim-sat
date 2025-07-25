import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MultiLineChart, LineConfig } from '../MultiLineChart';
import { DataPoint } from '../hooks/useChartScales';

const mockData: DataPoint[] = [
  { timestamp: '2023-01-01T10:00:00Z', temperature: 25, pressure: 1013, humidity: 60 },
  { timestamp: '2023-01-01T10:05:00Z', temperature: 26, pressure: 1014, humidity: 65 },
  { timestamp: '2023-01-01T10:10:00Z', temperature: 24, pressure: 1012, humidity: 58 },
];

const mockLines: LineConfig[] = [
  { key: 'temperature', name: 'Temperature', color: '#ff6b6b' },
  { key: 'pressure', name: 'Pressure', color: '#4ecdc4' },
];

describe('MultiLineChart', () => {
  it('renders without crashing', () => {
    render(<MultiLineChart data={mockData} lines={mockLines} />);
  });

  it('displays "No data available" when data is empty', () => {
    render(<MultiLineChart data={[]} lines={mockLines} />);
    expect(screen.getByText('No data available')).toBeInTheDocument();
  });

  it('renders legend when showLegend is true', () => {
    render(<MultiLineChart data={mockData} lines={mockLines} showLegend={true} />);
    expect(screen.getByText('Temperature')).toBeInTheDocument();
    expect(screen.getByText('Pressure')).toBeInTheDocument();
  });

  it('does not render legend when showLegend is false', () => {
    render(<MultiLineChart data={mockData} lines={mockLines} showLegend={false} />);
    expect(screen.queryByText('Temperature')).not.toBeInTheDocument();
    expect(screen.queryByText('Pressure')).not.toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <MultiLineChart 
        data={mockData} 
        lines={mockLines} 
        className="custom-chart" 
      />
    );
    expect(container.querySelector('.custom-chart')).toBeInTheDocument();
  });

  it('renders SVG element when data is provided', () => {
    const { container } = render(<MultiLineChart data={mockData} lines={mockLines} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('handles responsive width correctly', () => {
    const { container } = render(
      <MultiLineChart 
        data={mockData} 
        lines={mockLines} 
        width="100%" 
      />
    );
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '100%');
  });

  it('handles fixed width correctly', () => {
    const { container } = render(
      <MultiLineChart 
        data={mockData} 
        lines={mockLines} 
        width={400} 
      />
    );
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '400');
  });
}); 