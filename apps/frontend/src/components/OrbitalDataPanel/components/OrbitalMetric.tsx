import React from 'react';
import { Badge } from '@/components/ui/badge';

export type OrbitalMetricVariant = 'default' | 'primary' | 'outline' | 'grid';

interface OrbitalMetricProps {
  label: string;
  value: string;
  variant?: OrbitalMetricVariant;
  className?: string;
}

export const OrbitalMetric: React.FC<OrbitalMetricProps> = ({
  label,
  value,
  variant = 'outline',
  className = ''
}) => {
  if (variant === 'grid') {
    return (
      <div className={`space-y-1 ${className}`}>
        <span className="text-muted-foreground font-mono text-xs">{label}</span>
        <div className="text-foreground font-bold text-sm">
          {value}
        </div>
      </div>
    );
  }

  const badgeVariant = variant === 'primary' ? 'outline' : 'outline';
  const badgeClassName = variant === 'primary' 
    ? 'border-primary text-primary font-mono text-xs'
    : 'border-border text-foreground font-mono text-xs';

  return (
    <div className={`flex justify-between items-center ${className}`}>
      <span className="text-muted-foreground font-mono text-xs">{label}</span>
      <Badge variant={badgeVariant} className={badgeClassName}>
        {value}
      </Badge>
    </div>
  );
}; 