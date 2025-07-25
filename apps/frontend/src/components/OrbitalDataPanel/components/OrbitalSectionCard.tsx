import React from 'react';

interface OrbitalSectionCardProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const OrbitalSectionCard: React.FC<OrbitalSectionCardProps> = ({
  title,
  icon,
  children,
  className = ''
}) => {
  return (
    <div className={`border-b border-border p-3 ${className}`}>
      <div className="font-mono text-sm font-normal uppercase tracking-wider flex items-center px-3">
        {React.cloneElement(icon as React.ReactElement, { 
          // @ts-expect-error - mock data
          size: 16,
          className: "mr-2" 
        })}
        {title}
      </div>
      <div className="px-3 pt-2">
        {children}
      </div>
    </div>
  );
}; 