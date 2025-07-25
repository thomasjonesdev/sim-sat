import { useMemo } from 'react';
import { scaleLinear, scaleTime } from '@visx/scale';

export interface DataPoint {
  timestamp: string;
  [key: string]: number | string;
}

interface UseChartScalesProps {
  data: DataPoint[];
  keys: string[];
  innerWidth: number;
  innerHeight: number;
  paddingPercent?: number;
}

export const useChartScales = ({
  data,
  keys,
  innerWidth,
  innerHeight,
  paddingPercent = 0.1
}: UseChartScalesProps) => {
  return useMemo(() => {
    if (data.length === 0) {
      return { xScale: null, yScale: null };
    }

    // Parse timestamps and create time scale
    const timestamps = data.map(d => new Date(d.timestamp));
    const xScale = scaleTime({
      domain: [
        Math.min(...timestamps.map(d => d.getTime())), 
        Math.max(...timestamps.map(d => d.getTime()))
      ],
      range: [0, innerWidth],
    });

    // Find global min/max values across specified keys
    const allValues = data.flatMap(d => 
      keys.map(key => (d[key] as number) || 0)
    );
    const minValue = Math.min(...allValues);
    const maxValue = Math.max(...allValues);
    const range = maxValue - minValue || 1;

    const yScale = scaleLinear({
      domain: [
        minValue - range * paddingPercent, 
        maxValue + range * paddingPercent
      ],
      range: [innerHeight, 0],
    });

    return { xScale, yScale };
  }, [data, keys, innerWidth, innerHeight, paddingPercent]);
};

interface UseDualAxisScalesProps {
  data: DataPoint[];
  leftKey: string;
  rightKey: string;
  innerWidth: number;
  innerHeight: number;
  paddingPercent?: number;
}

export const useDualAxisScales = ({
  data,
  leftKey,
  rightKey,
  innerWidth,
  innerHeight,
  paddingPercent = 0.1
}: UseDualAxisScalesProps) => {
  return useMemo(() => {
    if (data.length === 0) {
      return { xScale: null, leftYScale: null, rightYScale: null };
    }

    // Parse timestamps and create time scale
    const timestamps = data.map(d => new Date(d.timestamp));
    const xScale = scaleTime({
      domain: [
        Math.min(...timestamps.map(d => d.getTime())), 
        Math.max(...timestamps.map(d => d.getTime()))
      ],
      range: [0, innerWidth],
    });

    // Left axis scale
    const leftValues = data.map(d => (d[leftKey] as number) || 0);
    const leftMin = Math.min(...leftValues);
    const leftMax = Math.max(...leftValues);
    const leftRange = leftMax - leftMin || 1;

    const leftYScale = scaleLinear({
      domain: [
        leftMin - leftRange * paddingPercent, 
        leftMax + leftRange * paddingPercent
      ],
      range: [innerHeight, 0],
    });

    // Right axis scale
    const rightValues = data.map(d => (d[rightKey] as number) || 0);
    const rightMin = Math.min(...rightValues);
    const rightMax = Math.max(...rightValues);
    const rightRange = rightMax - rightMin || 1;

    const rightYScale = scaleLinear({
      domain: [
        rightMin - rightRange * paddingPercent, 
        rightMax + rightRange * paddingPercent
      ],
      range: [innerHeight, 0],
    });

    return { xScale, leftYScale, rightYScale };
  }, [data, leftKey, rightKey, innerWidth, innerHeight, paddingPercent]);
}; 