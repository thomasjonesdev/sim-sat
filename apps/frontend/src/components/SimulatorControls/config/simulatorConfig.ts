import React from 'react';
import {
  IconPlayerPause,
  IconPlayerPlay,
  IconReload,
  IconClock,
  IconMapPin,
  IconRoute,
  IconEye,
  IconBolt,
  IconTemperature,
  IconAntenna
} from '@tabler/icons-react';
import type { FailureDefinition } from '../hooks/useFailureManagement';

export interface SimulationAction {
  key: string;
  label: string;
  icon: React.ComponentType<any>;
  variant?: 'default' | 'outline' | 'secondary';
  action: 'toggle' | 'reset' | 'realtime';
}

export interface ViewAction {
  key: string;
  label: string;
  icon: React.ComponentType<any>;
  action: 'toggle_follow' | 'toggle_paths' | 'reset_view';
  getLabel?: (isActive: boolean) => string;
}

export interface SliderConfig {
  min: number;
  max: number;
  step: number;
  formatValue: (value: number) => string;
}

export const simulationActionsConfig: SimulationAction[] = [
  {
    key: 'toggle',
    label: 'TOGGLE',
    icon: IconPlayerPlay, // Dynamic based on running state
    variant: 'default',
    action: 'toggle'
  },
  {
    key: 'reset',
    label: 'RESET',
    icon: IconReload,
    variant: 'outline',
    action: 'reset'
  },
  {
    key: 'realtime',
    label: 'REAL TIME',
    icon: IconClock,
    variant: 'outline',
    action: 'realtime'
  }
];

export const viewActionsConfig: ViewAction[] = [
  {
    key: 'follow',
    label: 'FOLLOW',
    icon: IconMapPin,
    action: 'toggle_follow',
    getLabel: (isActive: boolean) => isActive ? 'FOLLOWING' : 'FOLLOW'
  },
  {
    key: 'paths',
    label: 'PATH',
    icon: IconRoute,
    action: 'toggle_paths'
  },
  {
    key: 'reset_view',
    label: 'RESET VIEW',
    icon: IconEye,
    action: 'reset_view'
  }
];

export const failureDefinitionsConfig: FailureDefinition[] = [
  {
    key: 'power',
    label: 'POWER',
    icon: IconBolt,
    description: 'Power system failure simulation'
  },
  {
    key: 'thermal',
    label: 'THERMAL',
    icon: IconTemperature,
    description: 'Thermal system failure simulation'
  },
  {
    key: 'comm',
    label: 'COMM',
    icon: IconAntenna,
    description: 'Communication system failure simulation'
  }
];

export const timeScaleConfig: SliderConfig = {
  min: 0.1,
  max: 100,
  step: 0.1,
  formatValue: (value: number) => `${value.toFixed(1)}x`
};

export const updateRateConfig: SliderConfig = {
  min: 10,
  max: 100,
  step: 5,
  formatValue: (value: number) => `${value} Hz`
};

export const orbitalPathResolutionConfig: SliderConfig = {
  min: 0.5,
  max: 10,
  step: 0.5,
  formatValue: (value: number) => `${value}m`
};

export const orbitalPathOrbitOptions = [1, 2, 3];

export const compactButtonStyles = {
  base: "font-mono bg-transparent hover:text-black border-text-active text-text-active",
  variant: "font-mono text-xs border-text-active text-text-active hover:bg-text-active hover:text-black"
};

export const cardStyles = {
  card: "bg-card border-border",
  title: "text-foreground font-mono text-xs uppercase tracking-wider",
  primaryTitle: "text-primary font-mono text-sm uppercase tracking-wider flex items-center",
  titleIndicator: "w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"
};

export const buttonVariants = {
  simulation: {
    primary: "w-full justify-start font-mono bg-secondary-accent hover:bg-secondary-accent/90 text-black border-secondary-accent",
    outline: "w-full justify-start font-mono border-text-active text-text-active hover:bg-text-active hover:text-black"
  },
  compact: {
    base: "font-mono bg-transparent hover:text-black border-text-active text-text-active",
    withText: "font-mono text-xs border-text-active text-text-active hover:bg-text-active hover:text-black"
  }
}; 