import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { 
  orbitalPathOrbitOptions, 
  orbitalPathResolutionConfig, 
  cardStyles 
} from '../config/simulatorConfig';

interface OrbitalPathsCardProps {
  orbits: number;
  resolution: number;
  onOrbitsChange: (value: number) => void;
  onResolutionChange: (value: number) => void;
  className?: string;
}

export const OrbitalPathsCard: React.FC<OrbitalPathsCardProps> = ({
  orbits,
  resolution,
  onOrbitsChange,
  onResolutionChange,
  className = ''
}) => {
  const handleResolutionChange = (values: number[]) => {
    onResolutionChange(values[0]);
  };

  return (
    <Card className={`${cardStyles.card} ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className={cardStyles.title}>
          Orbital Paths
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground font-mono text-sm">Orbits</span>
            <span className="text-foreground font-mono text-sm">{orbits}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {orbitalPathOrbitOptions.map((orbitOption) => (
              <Button
                key={orbitOption}
                variant={orbits === orbitOption ? "default" : "outline"}
                onClick={() => onOrbitsChange(orbitOption)}
                className="font-mono text-xs"
                size="sm"
              >
                {orbitOption}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground font-mono text-sm">Resolution</span>
            <span className="text-foreground font-mono text-sm">
              {orbitalPathResolutionConfig.formatValue(resolution)}
            </span>
          </div>
          <Slider
            value={[resolution]}
            onValueChange={handleResolutionChange}
            max={orbitalPathResolutionConfig.max}
            min={orbitalPathResolutionConfig.min}
            step={orbitalPathResolutionConfig.step}
            className="w-full"
          />
        </div>
      </CardContent>
    </Card>
  );
}; 