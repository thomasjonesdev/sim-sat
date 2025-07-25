import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { viewActionsConfig, cardStyles, buttonVariants } from '../config/simulatorConfig';

interface ViewControlsCardProps {
  isFollowing: boolean;
  showPaths: boolean;
  onToggleFollow: () => void;
  onTogglePaths: () => void;
  onResetView: () => void;
  className?: string;
}

export const ViewControlsCard: React.FC<ViewControlsCardProps> = ({
  isFollowing,
  showPaths,
  onToggleFollow,
  onTogglePaths,
  onResetView,
  className = ''
}) => {
  const getActionHandler = (actionKey: string) => {
    switch (actionKey) {
      case 'toggle_follow':
        return onToggleFollow;
      case 'toggle_paths':
        return onTogglePaths;
      case 'reset_view':
        return onResetView;
      default:
        return () => {};
    }
  };

  const getButtonVariant = (actionKey: string): 'default' | 'outline' => {
    switch (actionKey) {
      case 'toggle_follow':
        return isFollowing ? 'default' : 'outline';
      case 'toggle_paths':
        return showPaths ? 'default' : 'outline';
      case 'reset_view':
      default:
        return 'outline';
    }
  };

  const getButtonLabel = (action: typeof viewActionsConfig[0]) => {
    if (action.getLabel) {
      const isActive = action.key === 'toggle_follow' ? isFollowing : showPaths;
      return action.getLabel(isActive);
    }
    return action.label;
  };

  const getButtonClassName = (actionKey: string) => {
    if (actionKey === 'reset_view') {
      return buttonVariants.simulation.outline;
    }
    return "w-full justify-start font-mono";
  };

  return (
    <Card className={`${cardStyles.card} ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className={cardStyles.title}>
          View
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {viewActionsConfig.map((action) => {
          const Icon = action.icon;
          return (
            <Button
              key={action.key}
              variant={getButtonVariant(action.key)}
              onClick={getActionHandler(action.key)}
              className={getButtonClassName(action.key)}
            >
              <Icon size={16} className="mr-2" />
              {getButtonLabel(action)}
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
}; 