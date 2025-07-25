import { useMemo } from 'react';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import type { EnhancedTLEItem } from '@sim-sat/shared';
import { 
  SatelliteNameCell,
  CategoryCell,
  CountryCell,
  LaunchDateCell,
  PeriodCell,
  InclinationCell,
  ApogeeCell,
  PerigeeCell,
  LastUpdatedCell
} from '../components/TableCells';

interface UseTableColumnsOptions {
  showActions?: boolean;
  showActiveToggle?: boolean;
  columnSizes?: Record<string, number>;
}

interface UseTableColumnsReturn {
  columns: ColumnDef<EnhancedTLEItem>[];
}

const columnHelper = createColumnHelper<EnhancedTLEItem>();

export const useTableColumns = (
  options: UseTableColumnsOptions = {}
): UseTableColumnsReturn => {
  const {
    showActions = true,
    showActiveToggle = true,
    columnSizes = {}
  } = options;

  const columns = useMemo(() => {
    const cols: ColumnDef<EnhancedTLEItem>[] = [];

    // Active toggle column
    if (showActiveToggle) {
      cols.push(
        // @ts-expect-error - mock data
        columnHelper.accessor('isActive', {
          id: 'active',
          header: '',
          size: columnSizes.active || 80,
          cell: () => null, // Handled in TableRow component
          meta: {
            headerClassName: 'text-center',
            cellClassName: 'text-center'
          }
        })
      );
    }

    // Name column
    cols.push(
      columnHelper.accessor('name', {
        header: 'Name',
        size: columnSizes.name || 250,
        cell: SatelliteNameCell
      })
    );

    // Category column
    cols.push(
      columnHelper.accessor('category', {
        header: 'Category',
        size: columnSizes.category || 120,
        cell: CategoryCell
      })
    );

    // Country column
    cols.push(
      columnHelper.accessor('country', {
        header: 'Country',
        size: columnSizes.country || 100,
        cell: CountryCell
      })
    );

    // Launch date column
    cols.push(
      columnHelper.accessor('launchDate', {
        header: 'Launch Date',
        size: columnSizes.launchDate || 100,
        cell: LaunchDateCell
      })
    );

    // Period column
    cols.push(
      columnHelper.accessor('period', {
        header: 'Period',
        size: columnSizes.period || 80,
        cell: PeriodCell
      })
    );

    // Inclination column
    cols.push(
      columnHelper.accessor('inclination', {
        header: 'Inclination',
        size: columnSizes.inclination || 90,
        cell: InclinationCell
      })
    );

    // Apogee column
    cols.push(
      columnHelper.accessor('apogee', {
        header: 'Apogee',
        size: columnSizes.apogee || 80,
        cell: ApogeeCell
      })
    );

    // Perigee column
    cols.push(
      columnHelper.accessor('perigee', {
        header: 'Perigee',
        size: columnSizes.perigee || 80,
        cell: PerigeeCell
      })
    );

    // Last updated column
    cols.push(
      columnHelper.accessor('lastUpdated', {
        header: 'Last Updated',
        size: columnSizes.lastUpdated || 120,
        cell: LastUpdatedCell
      })
    );

    // Actions column
    if (showActions) {
      cols.push(
        columnHelper.display({
          id: 'actions',
          header: '',
          size: columnSizes.actions || 120,
          cell: () => null, // Handled in TableRow component
        })
      );
    }

    return cols;
  }, [showActions, showActiveToggle, columnSizes]);

  return {
    columns
  };
}; 