import { useCallback, useMemo } from 'react';

export interface FailureDefinition {
  key: string;
  label: string;
  icon: React.ComponentType<any>;
  description?: string;
}

interface UseFailureManagementOptions {
  onFailureToggle?: (type: string) => void;
  failureDefinitions?: FailureDefinition[];
}

interface UseFailureManagementReturn {
  failures: Set<string>;
  failureDefinitions: FailureDefinition[];
  isFailureActive: (key: string) => boolean;
  toggleFailure: (key: string) => void;
  getFailureButtonVariant: (key: string) => 'destructive' | 'outline';
  hasAnyFailures: boolean;
  activeFailureCount: number;
}

export const useFailureManagement = (
  failures: Set<string> = new Set(),
  options: UseFailureManagementOptions = {}
): UseFailureManagementReturn => {
  const { onFailureToggle, failureDefinitions = [] } = options;

  const isFailureActive = useCallback((key: string): boolean => {
    return failures.has(key);
  }, [failures]);

  const toggleFailure = useCallback((key: string) => {
    onFailureToggle?.(key);
  }, [onFailureToggle]);

  const getFailureButtonVariant = useCallback((key: string): 'destructive' | 'outline' => {
    return failures.has(key) ? 'destructive' : 'outline';
  }, [failures]);

  const hasAnyFailures = useMemo(() => {
    return failures.size > 0;
  }, [failures.size]);

  const activeFailureCount = useMemo(() => {
    return failures.size;
  }, [failures.size]);

  return {
    failures,
    failureDefinitions,
    isFailureActive,
    toggleFailure,
    getFailureButtonVariant,
    hasAnyFailures,
    activeFailureCount
  };
}; 