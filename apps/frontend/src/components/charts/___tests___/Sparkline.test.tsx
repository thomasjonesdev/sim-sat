import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Sparkline } from '../Sparkline';

const mockData = [10, 15, 12, 18, 20, 16, 14, 22, 25, 19];

describe('Sparkline', () => {
  it('renders without crashing', () => {
    render(<Sparkline data={mockData} />);
  });

  it('renders SVG element', () => {
    const { container } = render(<Sparkline data={mockData} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('uses default dimensions when not specified', () => {
    const { container } = render(<Sparkline data={mockData} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '120');
    expect(svg).toHaveAttribute('height', '30');
  });

  it('uses custom dimensions when specified', () => {
    const { container } = render(<Sparkline data={mockData} width={200} height={50} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '200');
    expect(svg).toHaveAttribute('height', '50');
  });

  it('applies custom className', () => {
    const { container } = render(<Sparkline data={mockData} className="custom-sparkline" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveClass('custom-sparkline');
  });

  it('renders line path when data has sufficient points', () => {
    const { container } = render(<Sparkline data={mockData} />);
    expect(container.querySelector('path')).toBeInTheDocument();
  });

  it('renders transparent rect when data is insufficient', () => {
    const { container } = render(<Sparkline data={[1]} />);
    expect(container.querySelector('rect')).toBeInTheDocument();
    expect(container.querySelector('path')).not.toBeInTheDocument();
  });

  it('handles empty data gracefully', () => {
    const { container } = render(<Sparkline data={[]} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(container.querySelector('rect')).toBeInTheDocument();
  });

  it('limits data points when maxPoints is exceeded', () => {
    const largeData = Array.from({ length: 1000 }, (_, i) => i);
    const { container } = render(<Sparkline data={largeData} maxPoints={100} />);
    // Should still render successfully without errors
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('uses custom color when specified', () => {
    const { container } = render(<Sparkline data={mockData} color="#ff0000" />);
    const path = container.querySelector('path');
    expect(path).toHaveAttribute('stroke', '#ff0000');
  });

  it('uses custom stroke width when specified', () => {
    const { container } = render(<Sparkline data={mockData} strokeWidth={3} />);
    const path = container.querySelector('path');
    expect(path).toHaveAttribute('stroke-width', '3');
  });
}); 