import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface TelemetrySystemCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const TelemetrySystemCard: React.FC<TelemetrySystemCardProps> = ({
  title,
  icon,
  children,
  className = ''
}) => {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-foreground flex items-center">
          {React.cloneElement(icon as React.ReactElement, { 
            // @ts-expect-error - mock data
            size: 14, 
            className: "mr-2" 
          })}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {children}
      </CardContent>
    </Card>
  );
}; 