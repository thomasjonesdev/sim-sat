import React from 'react';
import { OrbitalSectionCard } from './OrbitalSectionCard';
import { OrbitalDataRow } from './OrbitalDataRow';
import { currentPositionConfig } from '../config/orbitalConfig';
import type { ProcessedOrbitalData } from '../hooks/useOrbitalData';

interface CurrentPositionCardProps {
  data: ProcessedOrbitalData['currentPosition'];
}

export const CurrentPositionCard: React.FC<CurrentPositionCardProps> = ({ data }) => {
  if (!data) return null;

  return (
    <OrbitalSectionCard 
      title={currentPositionConfig.title}
      icon={<currentPositionConfig.icon />}
    >
      <div className="space-y-2">
        {currentPositionConfig.fields.map((field) => (
          <OrbitalDataRow
            key={field.key}
            label={field.label}
            value={data[field.key as keyof typeof data]}
            unit={field.unit}
            badgeVariant={field.badgeVariant}
            badgeClassName={field.badgeClassName}
          />
        ))}
      </div>
    </OrbitalSectionCard>
  );
}; 