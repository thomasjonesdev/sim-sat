import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useFailureManagement } from '../hooks/useFailureManagement';
import { failureDefinitionsConfig, cardStyles } from '../config/simulatorConfig';

interface FailuresCardProps {
  failures?: Set<string>;
  onFailureToggle?: (type: string) => void;
  className?: string;
}

export const FailuresCard: React.FC<FailuresCardProps> = ({
  failures = new Set(),
  onFailureToggle,
  className = ''
}) => {
  const { 
    failureDefinitions, 
    toggleFailure, 
    getFailureButtonVariant 
  } = useFailureManagement(failures, {
    onFailureToggle,
    failureDefinitions: failureDefinitionsConfig
  });

  // Don't render if no failure toggle handler is provided
  if (!onFailureToggle) {
    return null;
  }

  return (
    <Card className={`${cardStyles.card} ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className={cardStyles.title}>
          Failures
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {failureDefinitions.map((failure) => {
          const Icon = failure.icon;
          return (
            <Button
              key={failure.key}
              variant={getFailureButtonVariant(failure.key)}
              onClick={() => toggleFailure(failure.key)}
              className="w-full justify-start font-mono"
              title={failure.description}
            >
              <Icon size={16} className="mr-2" />
              {failure.label}
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
}; 