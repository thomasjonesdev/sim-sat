import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { updateRateConfig, cardStyles } from '../config/simulatorConfig';

interface UpdateRateCardProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
}

export const UpdateRateCard: React.FC<UpdateRateCardProps> = ({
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
          Update Rate
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Slider
          value={[value]}
          onValueChange={handleValueChange}
          max={updateRateConfig.max}
          min={updateRateConfig.min}
          step={updateRateConfig.step}
          className="w-full"
        />
        <div className="text-right">
          <span className="text-muted-foreground font-mono text-sm">
            {updateRateConfig.formatValue(value)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}; 