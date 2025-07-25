import { useMemo } from 'react';

export interface ControlOption {
  value: number;
  label: string;
  displayValue?: string;
}

interface UseCompactControlsReturn {
  timeScaleOptions: ControlOption[];
  updateRateOptions: ControlOption[];
  formatTimeScale: (value: number) => string;
  formatUpdateRate: (value: number) => string;
}

export const useCompactControls = (): UseCompactControlsReturn => {
  const timeScaleOptions = useMemo((): ControlOption[] => [
    { value: 0.1, label: '0.1x', displayValue: '0.1x' },
    { value: 0.5, label: '0.5x', displayValue: '0.5x' },
    { value: 1, label: '1x', displayValue: '1x' },
    { value: 2, label: '2x', displayValue: '2x' },
    { value: 5, label: '5x', displayValue: '5x' },
    { value: 10, label: '10x', displayValue: '10x' },
    { value: 20, label: '20x', displayValue: '20x' },
    { value: 50, label: '50x', displayValue: '50x' }
  ], []);

  const updateRateOptions = useMemo((): ControlOption[] => [
    { value: 10, label: '10Hz', displayValue: '10Hz' },
    { value: 20, label: '20Hz', displayValue: '20Hz' },
    { value: 30, label: '30Hz', displayValue: '30Hz' },
    { value: 50, label: '50Hz', displayValue: '50Hz' },
    { value: 60, label: '60Hz', displayValue: '60Hz' },
    { value: 100, label: '100Hz', displayValue: '100Hz' }
  ], []);

  const formatTimeScale = (value: number): string => {
    return `${value}x`;
  };

  const formatUpdateRate = (value: number): string => {
    return `${value}Hz`;
  };

  return {
    timeScaleOptions,
    updateRateOptions,
    formatTimeScale,
    formatUpdateRate
  };
}; 