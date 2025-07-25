import { useMemo } from 'react';

export interface SystemFailureConfig {
  key: string;
  label: string;
  icon: string;
}

interface UseSystemFailuresOptions {
  customFailures?: SystemFailureConfig[];
}

interface UseSystemFailuresReturn {
  failureConfigs: SystemFailureConfig[];
  isFailureActive: (key: string) => boolean;
  getFailureButtonStyle: (key: string) => string;
}

const defaultFailureConfigs: SystemFailureConfig[] = [
  { key: 'power', label: 'Power System', icon: '⚡' },
  { key: 'thermal', label: 'Thermal', icon: '🌡️' },
  { key: 'comm', label: 'Communications', icon: '📡' }
];

export const useSystemFailures = (
  activeFailures: Set<string>,
  options: UseSystemFailuresOptions = {}
): UseSystemFailuresReturn => {
  const { customFailures } = options;

  const failureConfigs = useMemo(() => {
    return customFailures || defaultFailureConfigs;
  }, [customFailures]);

  const isFailureActive = (key: string): boolean => {
    return activeFailures.has(key);
  };

  const getFailureButtonStyle = (key: string): string => {
    const baseStyle = 'w-full text-left px-3 py-2 rounded font-mono text-xs uppercase tracking-wider transition-colors flex items-center';
    
    if (isFailureActive(key)) {
      return `${baseStyle} bg-destructive text-destructive-foreground`;
    } else {
      return `${baseStyle} bg-muted text-muted-foreground hover:bg-muted/80`;
    }
  };

  return {
    failureConfigs,
    isFailureActive,
    getFailureButtonStyle
  };
}; 