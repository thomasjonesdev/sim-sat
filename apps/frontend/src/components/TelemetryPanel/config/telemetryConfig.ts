import React from 'react';
import { 
  IconBattery, 
  IconThermometer, 
  IconWifi, 
  IconActivity,
  IconRocket
} from '@tabler/icons-react';
import type { SystemType } from '../hooks/useSystemHealth';
import type { TelemetryHistory } from '../hooks/useTelemetryHistory';

export interface TelemetryMetricConfig {
  key: keyof TelemetryHistory;
  label: string;
  unit: string;
  formatValue: (value: number) => string;
  precision?: number;
}

export interface TelemetrySystemConfig {
  title: string;
  systemType: SystemType;
  icon: React.ComponentType<any>;
  metrics: TelemetryMetricConfig[];
}

export const formatters = {
  percentage: (value: number, precision = 1) => `${value.toFixed(precision)}%`,
  watts: (value: number, precision = 0) => `${value.toFixed(precision)}W`,
  volts: (value: number, precision = 1) => `${value.toFixed(precision)}V`,
  celsius: (value: number, precision = 1) => `${value.toFixed(precision)}°C`,
  percent: (value: number, precision = 0) => `${value.toFixed(precision)}%`,
  percent2: (value: number, precision = 1) => `${value.toFixed(precision)}%`,
  kilobits: (value: number, precision = 1) => `${(value / 1000).toFixed(precision)}k`,
  degrees: (value: number, precision = 1) => `${value.toFixed(precision)}°`,
  kilometers: (value: number, precision = 0) => `${value.toFixed(precision)}km`,
  kmPerSecond: (value: number, precision = 1) => `${(value / 1000).toFixed(precision)}km/s`
};

export const telemetrySystemsConfig: TelemetrySystemConfig[] = [
  {
    title: 'POWER SYSTEM',
    systemType: 'power',
    icon: IconBattery,
    metrics: [
      {
        key: 'battery',
        label: 'Battery',
        unit: '%',
        formatValue: formatters.percentage
      },
      {
        key: 'solar',
        label: 'Solar',
        unit: 'W',
        formatValue: formatters.watts
      },
      {
        key: 'voltage',
        label: 'Voltage',
        unit: 'V',
        formatValue: formatters.volts
      }
    ]
  },
  {
    title: 'THERMAL SYSTEM',
    systemType: 'thermal',
    icon: IconThermometer,
    metrics: [
      {
        key: 'coreTemp',
        label: 'Core',
        unit: '°C',
        formatValue: formatters.celsius
      },
      {
        key: 'solarTemp',
        label: 'Solar',
        unit: '°C',
        formatValue: formatters.celsius
      },
      {
        key: 'batteryTemp',
        label: 'Battery',
        unit: '°C',
        formatValue: formatters.celsius
      }
    ]
  },
  {
    title: 'COMMUNICATIONS',
    systemType: 'comm',
    icon: IconWifi,
    metrics: [
      {
        key: 'signal',
        label: 'Signal',
        unit: '%',
        formatValue: formatters.percent
      },
      {
        key: 'dataRate',
        label: 'Data Rate',
        unit: 'kbps',
        formatValue: formatters.kilobits
      },
      {
        key: 'packetLoss',
        label: 'Packet Loss',
        unit: '%',
        formatValue: formatters.percent2
      }
    ]
  },
  {
    title: 'ATTITUDE CONTROL',
    systemType: 'attitude',
    icon: IconActivity,
    metrics: [
      {
        key: 'roll',
        label: 'Roll',
        unit: '°',
        formatValue: formatters.degrees
      },
      {
        key: 'pitch',
        label: 'Pitch',
        unit: '°',
        formatValue: formatters.degrees
      },
      {
        key: 'yaw',
        label: 'Yaw',
        unit: '°',
        formatValue: formatters.degrees
      }
    ]
  },
  {
    title: 'ORBITAL MECHANICS',
    systemType: 'orbital',
    icon: IconRocket,
    metrics: [
      {
        key: 'altitude',
        label: 'Altitude',
        unit: 'km',
        formatValue: formatters.kilometers
      },
      {
        key: 'velocity',
        label: 'Velocity',
        unit: 'km/s',
        formatValue: formatters.kmPerSecond
      }
    ]
  }
];

export const defaultTelemetryOptions = {
  maxPoints: 100,
  throttleMs: 10,
  sparklineWidth: 120,
  sparklineHeight: 30
}; 