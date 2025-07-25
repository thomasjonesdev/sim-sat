import React from 'react';

export type StatusIndicatorVariant = 'active' | 'inactive' | 'error' | 'warning';

interface StatusIndicatorProps {
  variant?: StatusIndicatorVariant;
  animate?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const variantStyles: Record<StatusIndicatorVariant, string> = {
  active: 'bg-primary',
  inactive: 'bg-muted-foreground',
  error: 'bg-destructive',
  warning: 'bg-yellow-500',
};

const sizeStyles = {
  sm: 'w-1.5 h-1.5',
  md: 'w-2 h-2',
  lg: 'w-3 h-3',
};

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  variant = 'active',
  animate = true,
  size = 'md',
  className = ''
}) => {
  const baseStyles = 'rounded-full';
  const variantClass = variantStyles[variant];
  const sizeClass = sizeStyles[size];
  const animationClass = animate ? 'animate-pulse' : '';

  return (
    <span 
      className={`${baseStyles} ${variantClass} ${sizeClass} ${animationClass} ${className}`}
      aria-label={`Status: ${variant}`}
    />
  );
}; 