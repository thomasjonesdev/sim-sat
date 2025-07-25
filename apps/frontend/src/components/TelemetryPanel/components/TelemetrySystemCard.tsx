import React from 'react';

interface TelemetrySystemCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const TelemetrySystemCard: React.FC<TelemetrySystemCardProps> = ({
  title,
  icon,
  children,
  className = ''
}) => {
  return (
    <div className={`border-b border-border p-3 ${className}`}>
      <div className="text-xs font-medium text-foreground flex items-center px-3">
        {React.cloneElement(icon as React.ReactElement, { 
          // @ts-expect-error - size is not typed correctly
          size: 14, 
          className: "mr-2" 
        })}
        {title}
      </div>
      <div className="space-y-3 px-3 pt-2">
        {children}
      </div>
    </div>
  );
}; 