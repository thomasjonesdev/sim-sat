import React from 'react';
import { OrbitalSectionCard } from './OrbitalSectionCard';
import { OrbitalDataRow } from './OrbitalDataRow';
import { anomalyAnglesConfig } from '../config/orbitalConfig';
import type { ProcessedOrbitalData } from '../hooks/useOrbitalData';

interface AnomalyAnglesCardProps {
  data: ProcessedOrbitalData['anomalyAngles'];
}

export const AnomalyAnglesCard: React.FC<AnomalyAnglesCardProps> = ({ data }) => {
  if (!data) return null;

  return (
    <OrbitalSectionCard 
      title={anomalyAnglesConfig.title}
      icon={<anomalyAnglesConfig.icon />}
    >
      <div className="space-y-2">
        {anomalyAnglesConfig.fields.map((field) => (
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