import { useMemo } from 'react';
import type { TelemetryHistory } from './useTelemetryHistory';

export type SystemType = 'power' | 'thermal' | 'comm' | 'attitude' | 'orbital';

export interface SystemThresholds {
  power: {
    battery: { critical: number; warning: number; };
    solar: { critical: number; warning: number; };
    voltage: { critical: number; warning: number; };
  };
  thermal: {
    coreTemp: { critical: number; warning: number; };
    solarTemp: { critical: number; warning: number; };
    batteryTemp: { critical: number; warning: number; };
  };
  comm: {
    signal: { critical: number; warning: number; };
    dataRate: { critical: number; warning: number; };
  };
}

export interface SystemColors {
  nominal: string;
  warning: string;
  critical: string;
  error: string;
}

interface UseSystemHealthOptions {
  thresholds?: Partial<SystemThresholds>;
  colors?: Partial<SystemColors>;
}

interface UseSystemHealthReturn {
  getSystemColor: (systemType: SystemType, telemetryKey?: keyof TelemetryHistory) => string;
  getSystemStatus: (systemType: SystemType) => 'nominal' | 'warning' | 'critical' | 'error';
  thresholds: SystemThresholds;
  colors: SystemColors;
}

const defaultThresholds: SystemThresholds = {
  power: {
    battery: { critical: 30, warning: 50 },
    solar: { critical: 100, warning: 200 },
    voltage: { critical: 26, warning: 27 }
  },
  thermal: {
    coreTemp: { critical: 45, warning: 40 },
    solarTemp: { critical: 60, warning: 55 },
    batteryTemp: { critical: 40, warning: 35 }
  },
  comm: {
    signal: { critical: 50, warning: 70 },
    dataRate: { critical: 1000, warning: 5000 }
  }
};

const defaultColors: SystemColors = {
  nominal: '#a4d4a2',
  warning: '#f59e0b',
  critical: '#ef4444',
  error: '#683536'
};

export const useSystemHealth = (
  failures: Set<string>,
  getCurrentValue: (key: keyof TelemetryHistory) => number,
  options: UseSystemHealthOptions = {}
): UseSystemHealthReturn => {
  const thresholds = useMemo(() => ({
    ...defaultThresholds,
    ...options.thresholds,
    power: { ...defaultThresholds.power, ...options.thresholds?.power },
    thermal: { ...defaultThresholds.thermal, ...options.thresholds?.thermal },
    comm: { ...defaultThresholds.comm, ...options.thresholds?.comm }
  }), [options.thresholds]);

  const colors = useMemo(() => ({
    ...defaultColors,
    ...options.colors
  }), [options.colors]);

  const getSystemStatus = (systemType: SystemType): 'nominal' | 'warning' | 'critical' | 'error' => {
    // Check for explicit system failure first
    if (failures.has(systemType)) {
      return 'error';
    }

    // For attitude and orbital systems, check if critical systems have failed
    if (systemType === 'attitude' || systemType === 'orbital') {
      const hasCriticalFailure = failures.has('power') || failures.has('comm');
      return hasCriticalFailure ? 'error' : 'nominal';
    }

    return 'nominal';
  };

  const getSystemColor = (systemType: SystemType, telemetryKey?: keyof TelemetryHistory): string => {
    const systemStatus = getSystemStatus(systemType);
    
    if (systemStatus === 'error') {
      return colors.error;
    }

    // Check specific telemetry thresholds
    if (telemetryKey) {
      const currentValue = getCurrentValue(telemetryKey);

      // Power system checks
      if (systemType === 'power') {
        switch (telemetryKey) {
          case 'battery':
            if (currentValue < thresholds.power.battery.critical) return colors.critical;
            if (currentValue < thresholds.power.battery.warning) return colors.warning;
            break;
          case 'solar':
            if (currentValue < thresholds.power.solar.critical) return colors.critical;
            if (currentValue < thresholds.power.solar.warning) return colors.warning;
            break;
          case 'voltage':
            if (currentValue < thresholds.power.voltage.critical) return colors.critical;
            if (currentValue < thresholds.power.voltage.warning) return colors.warning;
            break;
        }
      }

      // Thermal system checks
      if (systemType === 'thermal') {
        switch (telemetryKey) {
          case 'coreTemp':
            if (currentValue > thresholds.thermal.coreTemp.critical) return colors.critical;
            if (currentValue > thresholds.thermal.coreTemp.warning) return colors.warning;
            break;
          case 'solarTemp':
            if (currentValue > thresholds.thermal.solarTemp.critical) return colors.critical;
            if (currentValue > thresholds.thermal.solarTemp.warning) return colors.warning;
            break;
          case 'batteryTemp':
            if (currentValue > thresholds.thermal.batteryTemp.critical) return colors.critical;
            if (currentValue > thresholds.thermal.batteryTemp.warning) return colors.warning;
            break;
        }
      }

      // Communication system checks
      if (systemType === 'comm') {
        switch (telemetryKey) {
          case 'signal':
            if (currentValue < thresholds.comm.signal.critical) return colors.critical;
            if (currentValue < thresholds.comm.signal.warning) return colors.warning;
            break;
          case 'dataRate':
            if (currentValue < thresholds.comm.dataRate.critical) return colors.critical;
            if (currentValue < thresholds.comm.dataRate.warning) return colors.warning;
            break;
        }
      }
    }

    return colors.nominal;
  };

  return {
    getSystemColor,
    getSystemStatus,
    thresholds,
    colors
  };
}; 