import React from 'react';
import { IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { simulationActionsConfig, cardStyles, buttonVariants } from '../config/simulatorConfig';

interface SimulationControlsCardProps {
  isRunning: boolean;
  onToggleSimulation: () => void;
  onReset: () => void;
  onRealTime: () => void;
  className?: string;
}

export const SimulationControlsCard: React.FC<SimulationControlsCardProps> = ({
  isRunning,
  onToggleSimulation,
  onReset,
  onRealTime,
  className = ''
}) => {
  const getActionHandler = (actionKey: string) => {
    switch (actionKey) {
      case 'toggle':
        return onToggleSimulation;
      case 'reset':
        return onReset;
      case 'realtime':
        return onRealTime;
      default:
        return () => {};
    }
  };

  const getButtonLabel = (actionKey: string) => {
    if (actionKey === 'toggle') {
      return isRunning ? 'PAUSE' : 'PLAY';
    }
    const action = simulationActionsConfig.find(a => a.key === actionKey);
    return action?.label || '';
  };

  const getButtonIcon = (actionKey: string) => {
    if (actionKey === 'toggle') {
      return isRunning ? IconPlayerPause : IconPlayerPlay;
    }
    const action = simulationActionsConfig.find(a => a.key === actionKey);
    return action?.icon || IconPlayerPlay;
  };

  const getButtonClassName = (actionKey: string) => {
    if (actionKey === 'toggle') {
      return buttonVariants.simulation.primary;
    }
    return buttonVariants.simulation.outline;
  };

  return (
    <Card className={`${cardStyles.card} ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className={cardStyles.title}>
          Simulation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {simulationActionsConfig.map((action) => {
          const Icon = getButtonIcon(action.key);
          return (
            <Button
              key={action.key}
              onClick={getActionHandler(action.key)}
              className={getButtonClassName(action.key)}
            >
              <Icon size={16} className="mr-2" />
              {getButtonLabel(action.key)}
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
}; 