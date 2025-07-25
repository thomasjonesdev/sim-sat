import React from 'react';
import { Badge } from '@/components/ui/badge';

interface MetricRowProps {
  label: string;
  value: string | number;
  unit?: string;
  variant?: 'default' | 'secondary' | 'destructive' | 'outline';
  className?: string;
  labelClassName?: string;
  valueClassName?: string;
}

export const MetricRow: React.FC<MetricRowProps> = ({
  label,
  value,
  unit,
  variant = 'outline',
  className = '',
  labelClassName = '',
  valueClassName = ''
}) => {
  const displayValue = typeof value === 'number' ? value.toLocaleString() : value;
  const fullValue = unit ? `${displayValue} ${unit}` : displayValue;

  return (
    <div className={`flex justify-between items-center ${className}`}>
      <span className={`text-muted-foreground font-mono text-xs uppercase tracking-wider ${labelClassName}`}>
        {label}
      </span>
      <Badge 
        variant={variant} 
        className={`border-border text-foreground font-mono ${valueClassName}`}
      >
        {fullValue}
      </Badge>
    </div>
  );
}; 