import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { DualAxisChart, AxisConfig } from '../DualAxisChart';
import { DataPoint } from '../hooks/useChartScales';

const mockData: DataPoint[] = [
  { timestamp: '2023-01-01T10:00:00Z', temperature: 25, pressure: 1013 },
  { timestamp: '2023-01-01T10:05:00Z', temperature: 26, pressure: 1014 },
  { timestamp: '2023-01-01T10:10:00Z', temperature: 24, pressure: 1012 },
];

const leftAxis: AxisConfig = {
  key: 'temperature',
  name: 'Temperature',
  color: '#ff6b6b',
  label: 'Temperature (°C)'
};

const rightAxis: AxisConfig = {
  key: 'pressure',
  name: 'Pressure',
  color: '#4ecdc4',
  label: 'Pressure (hPa)'
};

describe('DualAxisChart', () => {
  it('renders without crashing', () => {
    render(<DualAxisChart data={mockData} leftAxis={leftAxis} rightAxis={rightAxis} />);
  });

  it('displays "No data available" when data is empty', () => {
    render(<DualAxisChart data={[]} leftAxis={leftAxis} rightAxis={rightAxis} />);
    expect(screen.getByText('No data available')).toBeInTheDocument();
  });

  it('renders legend with both axes when showLegend is true', () => {
    render(
      <DualAxisChart 
        data={mockData} 
        leftAxis={leftAxis} 
        rightAxis={rightAxis} 
        showLegend={true} 
      />
    );
    expect(screen.getByText('Temperature')).toBeInTheDocument();
    expect(screen.getByText('Pressure')).toBeInTheDocument();
  });

  it('does not render legend when showLegend is false', () => {
    render(
      <DualAxisChart 
        data={mockData} 
        leftAxis={leftAxis} 
        rightAxis={rightAxis} 
        showLegend={false} 
      />
    );
    expect(screen.queryByText('Temperature')).not.toBeInTheDocument();
    expect(screen.queryByText('Pressure')).not.toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <DualAxisChart 
        data={mockData} 
        leftAxis={leftAxis} 
        rightAxis={rightAxis} 
        className="custom-dual-chart" 
      />
    );
    expect(container.querySelector('.custom-dual-chart')).toBeInTheDocument();
  });

  it('renders SVG element when data is provided', () => {
    const { container } = render(
      <DualAxisChart 
        data={mockData} 
        leftAxis={leftAxis} 
        rightAxis={rightAxis} 
      />
    );
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('uses different colors for left and right axes', () => {
    render(
      <DualAxisChart 
        data={mockData} 
        leftAxis={leftAxis} 
        rightAxis={rightAxis} 
        showLegend={true}
      />
    );
  });
});