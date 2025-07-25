import React from 'react';
import { Separator } from '@/components/ui/separator';
import { OrbitalSectionCard } from './OrbitalSectionCard';
import { orbitalParametersConfig } from '../config/orbitalConfig';
import type { ProcessedOrbitalData } from '../hooks/useOrbitalData';

interface OrbitalParametersCardProps {
  data: ProcessedOrbitalData['orbitalParameters'];
}

export const OrbitalParametersCard: React.FC<OrbitalParametersCardProps> = ({ data }) => {
  if (!data) return null;

  // Split fields into two groups for the grid layout
  const firstGroup = orbitalParametersConfig.fields.slice(0, 4);
  const secondGroup = orbitalParametersConfig.fields.slice(4);

  return (
    <OrbitalSectionCard 
      title={orbitalParametersConfig.title}
      icon={<orbitalParametersConfig.icon />}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2 text-xs">
          {firstGroup.map((field) => (
            <div key={field.key} className="space-y-1">
              <span className="text-muted-foreground font-mono">{field.label}</span>
              <div className="text-foreground font-bold">
                {data[field.key as keyof typeof data]}{field.unit || ''}
              </div>
            </div>
          ))}
        </div>
        
        <Separator className="my-3" />
        
        <div className="grid grid-cols-2 gap-2 text-xs">
          {secondGroup.map((field) => (
            <div key={field.key} className="space-y-1">
              <span className="text-muted-foreground font-mono">{field.label}</span>
              <div className="text-foreground font-bold">
                {data[field.key as keyof typeof data]}{field.unit || ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </OrbitalSectionCard>
  );
}; 