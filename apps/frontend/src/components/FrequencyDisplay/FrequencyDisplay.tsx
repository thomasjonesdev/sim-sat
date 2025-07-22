import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface FrequencyDisplayProps {
  frequencyData: {
    actualFreq: number;
    dataPoints: number;
    simTime: string;
  };
}

export const FrequencyDisplay: React.FC<FrequencyDisplayProps> = ({ frequencyData }) => {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-primary font-mono text-sm uppercase tracking-wider flex items-center">
          <span className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></span>
          System Telemetry
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground font-mono text-xs">FREQ RATE</span>
          <Badge variant="outline" className="border-border text-foreground font-mono">
            {frequencyData.actualFreq} Hz
          </Badge>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground font-mono text-xs">DATA PTS</span>
          <Badge variant="outline" className="border-border text-foreground font-mono">
            {frequencyData.dataPoints.toLocaleString()}
          </Badge>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground font-mono text-xs">SIM TIME</span>
          <Badge variant="outline" className="border-border text-foreground font-mono">
            {frequencyData.simTime}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}; 