import { useState, useCallback } from 'react';
import type { SortingState, ColumnFiltersState, PaginationState } from '@tanstack/react-table';

interface UseTableStateOptions {
  initialPageSize?: number;
  initialSorting?: SortingState;
  initialFilters?: ColumnFiltersState;
}

interface UseTableStateReturn {
  // State values
  sorting: SortingState;
  columnFilters: ColumnFiltersState;
  globalFilter: string;
  showOnlyActive: boolean;
  pagination: PaginationState;
  
  // State setters
  setSorting: (sorting: SortingState) => void;
  setColumnFilters: (filters: ColumnFiltersState) => void;
  setGlobalFilter: (filter: string) => void;
  setShowOnlyActive: (showActive: boolean) => void;
  setPagination: (pagination: PaginationState) => void;
  
  // Actions
  clearAllFilters: () => void;
  resetPagination: () => void;
}

export const useTableState = (
  options: UseTableStateOptions = {}
): UseTableStateReturn => {
  const {
    initialPageSize = 50,
    initialSorting = [],
    initialFilters = []
  } = options;

  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(initialFilters);
  const [globalFilter, setGlobalFilter] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  const clearAllFilters = useCallback(() => {
    setGlobalFilter('');
    setColumnFilters([]);
    setSorting([]);
    setShowOnlyActive(false);
    setPagination({ pageIndex: 0, pageSize: initialPageSize });
  }, [initialPageSize]);

  const resetPagination = useCallback(() => {
    setPagination(prev => ({ ...prev, pageIndex: 0 }));
  }, []);

  return {
    // State values
    sorting,
    columnFilters,
    globalFilter,
    showOnlyActive,
    pagination,
    
    // State setters
    setSorting,
    setColumnFilters,
    setGlobalFilter,
    setShowOnlyActive,
    setPagination,
    
    // Actions
    clearAllFilters,
    resetPagination
  };
}; 