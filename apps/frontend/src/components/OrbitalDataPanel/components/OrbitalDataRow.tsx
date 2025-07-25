import React from 'react';
import { Badge } from '@/components/ui/badge';

interface OrbitalDataRowProps {
  label: string;
  value: string;
  unit?: string;
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
  badgeClassName?: string;
  className?: string;
}

export const OrbitalDataRow: React.FC<OrbitalDataRowProps> = ({
  label,
  value,
  unit,
  badgeVariant = 'outline',
  badgeClassName = 'border-border text-foreground',
  className = ''
}) => {
  const displayValue = unit ? `${value}${unit}` : value;

  return (
    <div className={`flex justify-between items-center ${className}`}>
      <span className="text-muted-foreground font-mono text-xs">{label}</span>
      <Badge 
        variant={badgeVariant} 
        className={`font-mono text-xs ${badgeClassName}`}
      >
        {displayValue}
      </Badge>
    </div>
  );
}; 