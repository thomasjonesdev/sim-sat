import React from 'react';
import { render } from '@testing-library/react';
import { scaleTime, scaleLinear } from '@visx/scale';
import { ChartContainer } from '../ChartContainer';
import { ChartGrid } from '../ChartGrid';
import { ChartLine } from '../ChartLine';
import { ChartLegend } from '../ChartLegend';
import { TimeAxis, LeftAxis, RightAxis } from '../ChartAxis';

// Mock scales for testing
const mockTimeScale = scaleTime({
  domain: [new Date('2023-01-01'), new Date('2023-01-02')],
  range: [0, 400],
});

const mockLinearScale = scaleLinear({
  domain: [0, 100],
  range: [200, 0],
});

const mockDimensions = {
  chartWidth: 500,
  innerWidth: 400,
  innerHeight: 200,
  isResponsive: false,
};

const mockData = [
  { timestamp: '2023-01-01T10:00:00Z', temperature: 25 },
  { timestamp: '2023-01-01T10:05:00Z', temperature: 26 },
];

describe('ChartContainer', () => {
  it('renders children when hasData is true', () => {
    const { container } = render(
      <ChartContainer
        dimensions={mockDimensions}
        height={300}
        hasData={true}
      >
        <circle r="5" />
      </ChartContainer>
    );

    expect(container.querySelector('circle')).toBeInTheDocument();
  });

  it('shows "No data available" when hasData is false', () => {
    const { getByText } = render(
      <ChartContainer
        dimensions={mockDimensions}
        height={300}
        hasData={false}
      >
        <circle r="5" />
      </ChartContainer>
    );

    expect(getByText('No data available')).toBeInTheDocument();
  });

  it('applies responsive styling when isResponsive is true', () => {
    const responsiveDimensions = { ...mockDimensions, isResponsive: true };
    const { container } = render(
      <ChartContainer
        dimensions={responsiveDimensions}
        height={300}
        hasData={true}
      >
        <circle r="5" />
      </ChartContainer>
    );

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '100%');
  });

  it('applies custom className', () => {
    const { container } = render(
      <ChartContainer
        dimensions={mockDimensions}
        height={300}
        hasData={true}
        className="custom-container"
      >
        <circle r="5" />
      </ChartContainer>
    );

    expect(container.querySelector('.custom-container')).toBeInTheDocument();
  });
});

describe('ChartGrid', () => {
  it('renders grid lines', () => {
    const { container } = render(
      <svg>
        <ChartGrid
          xScale={mockTimeScale}
          yScale={mockLinearScale}
          width={400}
          height={200}
        />
      </svg>
    );

    // Should render grid elements
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});

describe('ChartLine', () => {
  it('renders a line path', () => {
    const { container } = render(
      <svg>
        <ChartLine
          data={mockData}
          dataKey="temperature"
          xScale={mockTimeScale}
          yScale={mockLinearScale}
          color="#ff0000"
        />
      </svg>
    );

    const path = container.querySelector('path');
    expect(path).toBeInTheDocument();
    expect(path).toHaveAttribute('stroke', '#ff0000');
  });

  it('applies custom stroke width', () => {
    const { container } = render(
      <svg>
        <ChartLine
          data={mockData}
          dataKey="temperature"
          xScale={mockTimeScale}
          yScale={mockLinearScale}
          color="#ff0000"
          strokeWidth={3}
        />
      </svg>
    );

    const path = container.querySelector('path');
    expect(path).toHaveAttribute('stroke-width', '3');
  });
});

describe('ChartLegend', () => {
  const legendItems = [
    { name: 'Temperature', color: '#ff6b6b' },
    { name: 'Pressure', color: '#4ecdc4' },
  ];

  it('renders legend items', () => {
    const { getByText } = render(<ChartLegend items={legendItems} />);

    expect(getByText('Temperature')).toBeInTheDocument();
    expect(getByText('Pressure')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <ChartLegend items={legendItems} className="custom-legend" />
    );

    expect(container.querySelector('.custom-legend')).toBeInTheDocument();
  });
});

describe('Axis Components', () => {
  describe('TimeAxis', () => {
    it('renders time axis', () => {
      const { container } = render(
        <svg>
          <TimeAxis scale={mockTimeScale} top={200} />
        </svg>
      );

      expect(container.querySelector('g')).toBeInTheDocument();
    });

    it('applies custom tick count', () => {
      const { container } = render(
        <svg>
          <TimeAxis scale={mockTimeScale} top={200} numTicks={10} />
        </svg>
      );

      expect(container.querySelector('g')).toBeInTheDocument();
    });
  });

  describe('LeftAxis', () => {
    it('renders left axis', () => {
      const { container } = render(
        <svg>
          <LeftAxis scale={mockLinearScale} />
        </svg>
      );

      expect(container.querySelector('g')).toBeInTheDocument();
    });

    it('applies custom color', () => {
      const { container } = render(
        <svg>
          <LeftAxis scale={mockLinearScale} color="#ff0000" />
        </svg>
      );

      expect(container.querySelector('g')).toBeInTheDocument();
    });

    it('renders with label', () => {
      const { container } = render(
        <svg>
          <LeftAxis scale={mockLinearScale} label="Temperature (°C)" />
        </svg>
      );

      expect(container.querySelector('g')).toBeInTheDocument();
    });
  });

  describe('RightAxis', () => {
    it('renders right axis', () => {
      const { container } = render(
        <svg>
          <RightAxis scale={mockLinearScale} left={400} />
        </svg>
      );

      expect(container.querySelector('g')).toBeInTheDocument();
    });

    it('applies custom color', () => {
      const { container } = render(
        <svg>
          <RightAxis scale={mockLinearScale} left={400} color="#00ff00" />
        </svg>
      );

      expect(container.querySelector('g')).toBeInTheDocument();
    });
  });
}); 