import React from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
} from '@tanstack/react-table';
import { Card, CardContent } from '@/components/ui/card';
import type { EnhancedTLEItem } from '@sim-sat/shared';

// Custom hooks
import { useTableState } from './hooks/useTableState';
import { useTableData } from './hooks/useTableData';
import { useTableActions } from './hooks/useTableActions';
import { useTableColumns } from './hooks/useTableColumns';

// Components
import { TableControls } from './components/TableControls';
import { TableHeader } from './components/TableHeader';
import { TableRow } from './components/TableRow';
import { TablePagination } from './components/TablePagination';
import { EmptyState } from './components/EmptyState';

// Configuration
import { defaultTableConfig, defaultColumnSizes } from './config/tableConfig';

interface SatelliteDatabaseProps {
  satellites: EnhancedTLEItem[];
  activeSatellites: Set<string>;
  onToggleActive: (id: string, active: boolean) => void;
  onSelectSatellite?: (satellite: EnhancedTLEItem) => void;
  selectedSatelliteId?: string;
  onFollowSatellite?: (satelliteName: string) => void;
  onShowDetails?: (satellite: EnhancedTLEItem) => void;
  className?: string;
}

const SatelliteDatabaseComponent: React.FC<SatelliteDatabaseProps> = ({
  satellites,
  activeSatellites,
  onToggleActive,
  onSelectSatellite,
  selectedSatelliteId,
  onFollowSatellite,
  onShowDetails,
  className = ''
}) => {
  // Table state management
  const {
    sorting,
    columnFilters,
    globalFilter,
    showOnlyActive,
    pagination,
    setSorting,
    setColumnFilters,
    setGlobalFilter,
    setShowOnlyActive,
    setPagination,
    clearAllFilters
  } = useTableState({
    initialPageSize: defaultTableConfig.pagination.defaultPageSize
  });

  // Data processing
  const { filteredData } = useTableData(satellites, activeSatellites, {
    showOnlyActive
  });

  // Actions handling
  const {
    handleToggleActive,
    handleSelectSatellite,
    handleFollowSatellite,
    handleShowDetails
  } = useTableActions({
    onToggleActive,
    onSelectSatellite,
    onFollowSatellite,
    onShowDetails
  });

  // Column definitions
  const { columns } = useTableColumns({
    showActions: Boolean(onSelectSatellite || onFollowSatellite || onShowDetails),
    showActiveToggle: Boolean(onToggleActive),
    // @ts-expect-error - defaultColumnSizes has odd string keys
    columnSizes: defaultColumnSizes
  });

  // Table instance
  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      pagination,
    },
    // @ts-expect-error - setSorting, setColumnFilters, setGlobalFilter, setPagination are not typed correctly
    onSortingChange: setSorting,
    // @ts-expect-error - setSorting, setColumnFilters, setGlobalFilter, setPagination are not typed correctly
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    // @ts-expect-error - setSorting, setColumnFilters, setGlobalFilter, setPagination are not typed correctly
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    debugTable: false,
  });

  // Get paginated rows
  const { rows } = table.getRowModel();

  return (
    <Card className={`bg-card border-border pt-4 ${className}`}>
      <CardContent className="space-y-4">
        {/* Controls */}
        <TableControls
          globalFilter={globalFilter}
          onGlobalFilterChange={setGlobalFilter}
          showOnlyActive={showOnlyActive}
          onShowOnlyActiveChange={setShowOnlyActive}
          onClearFilters={clearAllFilters}
          searchPlaceholder="Search satellites..."
          showActiveToggle={Boolean(onToggleActive)}
        />

        {/* Table Container */}
        <div className={defaultTableConfig.styling.table.container}>
          {/* Header */}
          <TableHeader headerGroups={table.getHeaderGroups()} />

          {/* Body */}
          <div className={defaultTableConfig.styling.table.body}>
            {rows.map(row => (
              <TableRow
                key={row.id}
                row={row}
                selectedSatelliteId={selectedSatelliteId}
                activeSatellites={activeSatellites}
                onToggleActive={handleToggleActive}
                onSelectSatellite={onSelectSatellite ? handleSelectSatellite : undefined}
                onFollowSatellite={onFollowSatellite ? handleFollowSatellite : undefined}
                onShowDetails={onShowDetails ? handleShowDetails : undefined}
              />
            ))}
          </div>
        </div>

        {/* Pagination */}
        <TablePagination
          table={table}
          pageSizeOptions={defaultTableConfig.pagination.pageSizeOptions}
        />

        {/* Empty State */}
        {table.getFilteredRowModel().rows.length === 0 && (
          <EmptyState
            onClearFilters={clearAllFilters}
            message="No satellites found matching your criteria"
            showClearButton={true}
          />
        )}
      </CardContent>
    </Card>
  );
};

// Memoize component to prevent unnecessary re-renders
export const SatelliteDatabase = React.memo(SatelliteDatabaseComponent); 