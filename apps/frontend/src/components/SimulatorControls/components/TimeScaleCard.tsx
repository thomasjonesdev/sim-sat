import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { timeScaleConfig, cardStyles } from '../config/simulatorConfig';

interface TimeScaleCardProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
}

export const TimeScaleCard: React.FC<TimeScaleCardProps> = ({
  value,
  onChange,
  className = ''
}) => {
  const handleValueChange = (values: number[]) => {
    onChange(values[0]);
  };

  return (
    <Card className={`${cardStyles.card} ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className={cardStyles.title}>
          Time Scale
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Slider
          value={[value]}
          onValueChange={handleValueChange}
          max={timeScaleConfig.max}
          min={timeScaleConfig.min}
          step={timeScaleConfig.step}
          className="w-full"
        />
        <div className="text-right">
          <span className="text-muted-foreground font-mono text-sm">
            {timeScaleConfig.formatValue(value)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}; 