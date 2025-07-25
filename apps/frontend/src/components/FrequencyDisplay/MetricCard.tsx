import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusIndicator, StatusIndicatorVariant } from './StatusIndicator';

interface MetricCardProps {
  title: string;
  children: React.ReactNode;
  showStatusIndicator?: boolean;
  statusVariant?: StatusIndicatorVariant;
  className?: string;
  contentClassName?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  children,
  showStatusIndicator = false,
  statusVariant = 'active',
  className = '',
  contentClassName = ''
}) => {
  return (
    <Card className={`bg-card border-border ${className}`}>
      <CardHeader className="pb-3">
        <CardTitle className="text-primary font-mono text-sm uppercase tracking-wider flex items-center">
          {showStatusIndicator && (
            <StatusIndicator 
              variant={statusVariant} 
              className="mr-2" 
            />
          )}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className={`space-y-3 ${contentClassName}`}>
        {children}
      </CardContent>
    </Card>
  );
}; 