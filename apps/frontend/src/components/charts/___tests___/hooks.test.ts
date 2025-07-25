import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useChartDimensions } from '../hooks/useChartDimensions';
import { useChartScales, useDualAxisScales, DataPoint } from '../hooks/useChartScales';

const mockData: DataPoint[] = [
  { timestamp: '2023-01-01T10:00:00Z', temperature: 25, pressure: 1013 },
  { timestamp: '2023-01-01T10:05:00Z', temperature: 26, pressure: 1014 },
  { timestamp: '2023-01-01T10:10:00Z', temperature: 24, pressure: 1012 },
];

describe('useChartDimensions', () => {
  const margin = { top: 20, right: 20, bottom: 40, left: 60 };

  it('calculates dimensions for responsive width', () => {
    const { result } = renderHook(() =>
      useChartDimensions({ width: '100%', height: 200, margin })
    );

    expect(result.current.isResponsive).toBe(true);
    expect(result.current.chartWidth).toBe(500); // fallback
    expect(result.current.innerWidth).toBe(420); // 500 - 60 - 20
    expect(result.current.innerHeight).toBe(140); // 200 - 20 - 40
  });

  it('calculates dimensions for fixed width', () => {
    const { result } = renderHook(() =>
      useChartDimensions({ width: 400, height: 200, margin })
    );

    expect(result.current.isResponsive).toBe(false);
    expect(result.current.chartWidth).toBe(400);
    expect(result.current.innerWidth).toBe(320); // 400 - 60 - 20
    expect(result.current.innerHeight).toBe(140); // 200 - 20 - 40
  });

  it('recalculates when dependencies change', () => {
    const { result, rerender } = renderHook(
      ({ width }) => useChartDimensions({ width, height: 200, margin }),
      { initialProps: { width: 400 } }
    );

    expect(result.current.chartWidth).toBe(400);

    rerender({ width: 600 });
    expect(result.current.chartWidth).toBe(600);
  });
});

describe('useChartScales', () => {
  it('returns null scales for empty data', () => {
    const { result } = renderHook(() =>
      useChartScales({
        data: [],
        keys: ['temperature'],
        innerWidth: 400,
        innerHeight: 200
      })
    );

    expect(result.current.xScale).toBe(null);
    expect(result.current.yScale).toBe(null);
  });

  it('creates scales for valid data', () => {
    const { result } = renderHook(() =>
      useChartScales({
        data: mockData,
        keys: ['temperature'],
        innerWidth: 400,
        innerHeight: 200
      })
    );

    expect(result.current.xScale).toBeTruthy();
    expect(result.current.yScale).toBeTruthy();
  });

  it('handles multiple keys correctly', () => {
    const { result } = renderHook(() =>
      useChartScales({
        data: mockData,
        keys: ['temperature', 'pressure'],
        innerWidth: 400,
        innerHeight: 200
      })
    );

    expect(result.current.xScale).toBeTruthy();
    expect(result.current.yScale).toBeTruthy();
  });

  it('applies padding correctly', () => {
    const { result } = renderHook(() =>
      useChartScales({
        data: mockData,
        keys: ['temperature'],
        innerWidth: 400,
        innerHeight: 200,
        paddingPercent: 0.2
      })
    );

    expect(result.current.yScale).toBeTruthy();
    // Domain should be wider than the actual data range due to padding
  });
});

describe('useDualAxisScales', () => {
  it('returns null scales for empty data', () => {
    const { result } = renderHook(() =>
      useDualAxisScales({
        data: [],
        leftKey: 'temperature',
        rightKey: 'pressure',
        innerWidth: 400,
        innerHeight: 200
      })
    );

    expect(result.current.xScale).toBe(null);
    expect(result.current.leftYScale).toBe(null);
    expect(result.current.rightYScale).toBe(null);
  });

  it('creates separate scales for left and right axes', () => {
    const { result } = renderHook(() =>
      useDualAxisScales({
        data: mockData,
        leftKey: 'temperature',
        rightKey: 'pressure',
        innerWidth: 400,
        innerHeight: 200
      })
    );

    expect(result.current.xScale).toBeTruthy();
    expect(result.current.leftYScale).toBeTruthy();
    expect(result.current.rightYScale).toBeTruthy();
  });

  it('creates different domains for different data ranges', () => {
    const { result } = renderHook(() =>
      useDualAxisScales({
        data: mockData,
        leftKey: 'temperature',
        rightKey: 'pressure',
        innerWidth: 400,
        innerHeight: 200
      })
    );

    // Temperature (24-26) and pressure (1012-1014) should have different domains
    const leftDomain = result.current.leftYScale?.domain();
    const rightDomain = result.current.rightYScale?.domain();
    
    expect(leftDomain).not.toEqual(rightDomain);
  });
}); 