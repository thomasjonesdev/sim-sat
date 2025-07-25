import React from 'react';
import { OrbitalSectionCard } from './OrbitalSectionCard';
import { useSystemFailures } from '../hooks/useSystemFailures';
import { systemFailuresConfig } from '../config/orbitalConfig';

interface SystemFailuresCardProps {
  failures: Set<string>;
  onFailureToggle: (type: string) => void;
  className?: string;
}

export const SystemFailuresCard: React.FC<SystemFailuresCardProps> = ({
  failures,
  onFailureToggle,
  className = ''
}) => {
  const { failureConfigs, getFailureButtonStyle, isFailureActive } = useSystemFailures(failures);

  return (
    <div className={`mt-auto ${className}`}>
      <div className="p-3">
        <div className="font-mono text-sm font-normal uppercase tracking-wider flex items-center px-3">
          <systemFailuresConfig.icon size={14} className="mr-2" />
          {systemFailuresConfig.title}
        </div>
        <div className="px-3">
          <div className="space-y-2 pt-3">
            {failureConfigs.map((failure) => (
              <button
                key={failure.key}
                onClick={() => onFailureToggle(failure.key)}
                className={getFailureButtonStyle(failure.key)}
              >
                <span className="mr-2">{failure.icon}</span>
                {failure.label}
                {isFailureActive(failure.key) && (
                  <span className="ml-auto text-xs">ACTIVE</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}; 