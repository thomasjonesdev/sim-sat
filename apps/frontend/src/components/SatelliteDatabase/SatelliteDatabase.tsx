import React, { useMemo, useState, useCallback } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
  type PaginationState,
} from '@tanstack/react-table';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { 
  IconSatellite,
  IconSearch,
  IconFilter,
  IconArrowUp,
  IconArrowDown,
  IconChevronsDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconEye,
  IconEyeOff,
  IconCalendar,
  IconGlobe,
  IconFocus
} from '@tabler/icons-react';
import type { EnhancedTLEItem } from '@sim-sat/shared';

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

// Memoized row component to prevent re-renders
const SatelliteRow = React.memo<{
  row: any;
  selectedSatelliteId?: string;
  activeSatellites: Set<string>;
  onToggleActive: (id: string, active: boolean) => void;
  onSelectSatellite?: (satellite: EnhancedTLEItem) => void;
  onFollowSatellite?: (satelliteName: string) => void;
  onShowDetails?: (satellite: EnhancedTLEItem) => void;
}>(({ row, selectedSatelliteId, activeSatellites, onToggleActive, onSelectSatellite, onFollowSatellite, onShowDetails }) => {
  const handleToggle = useCallback((checked: boolean) => {
    onToggleActive(row.original.id, checked);
  }, [row.original.id, onToggleActive]);

  const handleSelect = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectSatellite?.(row.original);
  }, [row.original, onSelectSatellite]);

  return (
    <div
      key={row.id}
      className={`flex w-full border-b border-border hover:bg-muted/50 ${
        selectedSatelliteId === row.original.id ? 'bg-primary/10' : ''
      }`}
    >
      {row.getVisibleCells().map((cell: any) => {
        // Handle special columns with actions
        if (cell.column.id === 'active') {
          return (
            <div
              key={cell.id}
              className="px-3 py-3 text-sm border-r border-border last:border-r-0 flex items-center flex-1"
              style={{ minWidth: cell.column.getSize() }}
            >
              <div className="flex items-center justify-center">
                <Switch
                  checked={activeSatellites.has(row.original.id)}
                  onCheckedChange={handleToggle}
                />
              </div>
            </div>
          );
        }
        
        if (cell.column.id === 'actions') {
          return (
            <div
              key={cell.id}
              className="px-3 py-3 text-sm border-r border-border last:border-r-0 flex items-center flex-1"
              style={{ minWidth: cell.column.getSize() }}
            >
              <div className="flex items-center justify-center gap-1">
                {/* Follow button - only show if satellite is active */}
                {activeSatellites.has(row.original.id) && onFollowSatellite && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onFollowSatellite(row.original.name);
                    }}
                    className="p-1 h-8 w-8"
                    title="Follow this satellite"
                  >
                    <IconFocus className="w-4 h-4" />
                  </Button>
                )}
                
                {/* Eye button for details modal */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onShowDetails?.(row.original);
                  }}
                  className={`p-1 h-8 w-8 ${selectedSatelliteId === row.original.id ? 'bg-primary/20' : ''}`}
                  title="View satellite details"
                >
                  {selectedSatelliteId === row.original.id ? (
                    <IconEye className="w-4 h-4" />
                  ) : (
                    <IconEyeOff className="w-4 h-4" />
                  )}
                </Button>
                
                {/* Select button (unchanged functionality) */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSelect}
                  className="p-1 h-8 w-8"
                  title="Select satellite"
                >
                  <IconSatellite className="w-4 h-4" />
                </Button>
              </div>
            </div>
          );
        }

        // Regular cell
        return (
          <div
            key={cell.id}
            className="px-3 py-3 text-sm border-r border-border last:border-r-0 flex items-center flex-1"
            style={{ minWidth: cell.column.getSize() }}
          >
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </div>
        );
      })}
    </div>
  );
});

const columnHelper = createColumnHelper<EnhancedTLEItem>();

export const SatelliteDatabase: React.FC<SatelliteDatabaseProps> = ({
  satellites,
  activeSatellites,
  onToggleActive,
  onSelectSatellite,
  selectedSatelliteId,
  onFollowSatellite,
  onShowDetails,
  className = ''
}) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(false);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 50,
  });

  // Filter satellites based on active toggle - memoize properly
  const filteredSatellites = useMemo(() => {
    if (!showOnlyActive) return satellites;
    return satellites.filter(sat => activeSatellites.has(sat.id));
  }, [satellites, activeSatellites, showOnlyActive]);

  // Memoize callbacks to prevent re-renders
  const memoizedToggleActive = useCallback((id: string, active: boolean) => {
    console.log(`Toggle ${id}: ${active}`);
    onToggleActive(id, active);
  }, [onToggleActive]);

  const memoizedSelectSatellite = useCallback((satellite: EnhancedTLEItem) => {
    console.log(`Select ${satellite.name}`);
    onSelectSatellite?.(satellite);
  }, [onSelectSatellite]);

  const columns = useMemo(
    () => [
      columnHelper.accessor('isActive', {
        id: 'active',
        header: '',
        size: 80,
        cell: () => null, // Handled in SatelliteRow component
        meta: {
          headerClassName: 'text-center',
          cellClassName: 'text-center'
        }
      }),
      columnHelper.accessor('name', {
        header: 'Name',
        size: 250,
        cell: ({ getValue, row }) => (
          <div className="flex items-center space-x-2">
            <span 
              className="w-3 h-3 rounded-full border border-border/30 flex-shrink-0"
              style={{ backgroundColor: row.original.color }}
              title={`Satellite color: ${row.original.color}`}
            />
            <div className="space-y-1">
              <div className="font-mono text-sm font-medium text-foreground">
                {getValue()}
              </div>
              {row.original.noradId && (
                <div className="text-xs text-muted-foreground">
                  NORAD: {row.original.noradId}
                </div>
              )}
            </div>
          </div>
        )
      }),
      columnHelper.accessor('category', {
        header: 'Category',
        size: 120,
        cell: ({ getValue }) => {
          const category = getValue();
          const categoryColors: Record<string, string> = {
            'communications': 'bg-blue-500/20 text-blue-400 border-blue-500/50',
            'stations': 'bg-green-500/20 text-green-400 border-green-500/50',
            'weather': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
            'navigation': 'bg-purple-500/20 text-purple-400 border-purple-500/50',
            'science': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
            'earth-observation': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
            'debris': 'bg-red-500/20 text-red-400 border-red-500/50',
            'rocket-bodies': 'bg-orange-500/20 text-orange-400 border-orange-500/50',
            'cubesats': 'bg-pink-500/20 text-pink-400 border-pink-500/50',
            'other': 'bg-gray-500/20 text-gray-400 border-gray-500/50'
          };
          
          return (
            <Badge 
              variant="outline" 
              className={`text-xs font-mono ${categoryColors[category || 'other']}`}
            >
              {category || 'other'}
            </Badge>
          );
        }
      }),
      columnHelper.accessor('country', {
        header: 'Country',
        size: 100,
        cell: ({ getValue }) => {
          const country = getValue();
          return (
            <div className="text-xs font-mono text-muted-foreground">
              {country || 'N/A'}
            </div>
          );
        }
      }),
      columnHelper.accessor('launchDate', {
        header: 'Launch Date',
        size: 100,
        cell: ({ getValue }) => {
          const date = getValue();
          if (!date) return <span className="text-muted-foreground">N/A</span>;
          
          try {
            const formatted = new Date(date).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: '2-digit'
            });
            return (
              <div className="flex items-center gap-1 text-xs">
                <IconCalendar className="w-3 h-3 text-muted-foreground" />
                <span>{formatted}</span>
              </div>
            );
          } catch {
            return <span className="text-xs text-muted-foreground">{date}</span>;
          }
        }
      }),
      columnHelper.accessor('period', {
        header: 'Period',
        size: 80,
        cell: ({ getValue }) => {
          const period = getValue();
          if (!period) return <span className="text-muted-foreground">N/A</span>;
          
          return (
            <div className="text-xs font-mono">
              {period.toFixed(1)}m
            </div>
          );
        }
      }),
      columnHelper.accessor('inclination', {
        header: 'Inclination',
        size: 90,
        cell: ({ getValue }) => {
          const inclination = getValue();
          if (inclination === undefined) return <span className="text-muted-foreground">N/A</span>;
          
          return (
            <div className="flex items-center gap-1 text-xs font-mono">
              <IconGlobe className="w-3 h-3 text-muted-foreground" />
              {inclination.toFixed(1)}°
            </div>
          );
        }
      }),
      columnHelper.accessor('apogee', {
        header: 'Apogee',
        size: 80,
        cell: ({ getValue }) => {
          const apogee = getValue();
          if (!apogee) return <span className="text-muted-foreground">N/A</span>;
          
          return (
            <div className="text-xs font-mono">
              {apogee.toLocaleString()}km
            </div>
          );
        }
      }),
      columnHelper.accessor('perigee', {
        header: 'Perigee',
        size: 80,
        cell: ({ getValue }) => {
          const perigee = getValue();
          if (!perigee) return <span className="text-muted-foreground">N/A</span>;
          
          return (
            <div className="text-xs font-mono">
              {perigee.toLocaleString()}km
            </div>
          );
        }
      }),
      columnHelper.accessor('lastUpdated', {
        header: 'Last Updated',
        size: 120,
        cell: ({ getValue }) => {
          const lastUpdated = getValue();
          if (!lastUpdated) return <span className="text-muted-foreground">N/A</span>;
          
          const ageMs = Date.now() - lastUpdated;
          const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));
          
          let badgeClass = '';
          if (ageDays <= 3) badgeClass = 'bg-green-500/20 text-green-400 border-green-500/50';
          else if (ageDays <= 7) badgeClass = 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
          else badgeClass = 'bg-red-500/20 text-red-400 border-red-500/50';
          
          return (
            <Badge variant="outline" className={`text-xs font-mono ${badgeClass}`}>
              {ageDays}d
            </Badge>
          );
        }
      }),
      columnHelper.display({
        id: 'actions',
        header: '',
        size: 120,
        cell: () => null, // Handled in SatelliteRow component
      })
    ] as ColumnDef<EnhancedTLEItem>[],
    [] // No dependencies - columns are stable
  );

  const table = useReactTable({
    data: filteredSatellites,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    debugTable: false,
  });

  // Get paginated rows
  const { rows } = table.getRowModel();

  const handleClearFilters = useCallback(() => {
    setGlobalFilter('');
    setColumnFilters([]);
    setSorting([]);
    setShowOnlyActive(false);
    setPagination({ pageIndex: 0, pageSize: 50 });
  }, []);

  return (
    <Card className={`bg-card border-border pt-4 ${className}`}>
      <CardContent className="space-y-4">
        {/* Controls */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={globalFilter ?? ''}
                onChange={(e) => setGlobalFilter(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-border rounded-md bg-muted text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Search satellites..."
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Switch
              checked={showOnlyActive}
              onCheckedChange={setShowOnlyActive}
              id="show-active"
            />
            <label htmlFor="show-active" className="text-sm text-muted-foreground">
              Active only
            </label>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleClearFilters}
            className="flex items-center gap-2"
          >
            <IconFilter className="w-4 h-4" />
            Clear
          </Button>
        </div>

        {/* Table Container */}
        <div className="border border-border rounded-md w-full">
          {/* Header */}
          <div className="bg-muted border-b border-border">
            {table.getHeaderGroups().map(headerGroup => (
              <div key={headerGroup.id} className="flex w-full">
                {headerGroup.headers.map(header => (
                  <div
                    key={header.id}
                    className="px-3 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider border-r border-border last:border-r-0 flex items-center gap-2 flex-1"
                    style={{ minWidth: header.getSize() }}
                  >
                    {header.isPlaceholder ? null : (
                      <div
                        className={`flex items-center gap-2 ${
                          header.column.getCanSort() ? 'cursor-pointer select-none hover:text-foreground' : ''
                        }`}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanSort() && (
                          <span className="flex flex-col">
                            {header.column.getIsSorted() === 'asc' ? (
                              <IconArrowUp className="w-3 h-3" />
                            ) : header.column.getIsSorted() === 'desc' ? (
                              <IconArrowDown className="w-3 h-3" />
                            ) : (
                              <IconChevronsDown className="w-3 h-3" />
                            )}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Table Body */}
          <div className="bg-background">
            {rows.map(row => (
              <SatelliteRow
                key={row.id}
                row={row}
                selectedSatelliteId={selectedSatelliteId}
                activeSatellites={activeSatellites}
                onToggleActive={memoizedToggleActive}
                onSelectSatellite={memoizedSelectSatellite}
                onFollowSatellite={onFollowSatellite}
                onShowDetails={onShowDetails}
              />
            ))}
          </div>
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} to{' '}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}{' '}
            of {table.getFilteredRowModel().rows.length} satellites
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Page size:</span>
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="px-2 py-1 border border-border rounded bg-card text-foreground text-sm"
              >
                {[25, 50, 100, 200].map(pageSize => (
                  <option key={pageSize} value={pageSize}>
                    {pageSize}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <IconChevronsLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <IconChevronLeft className="w-4 h-4" />
              </Button>
              
              <div className="flex items-center gap-1 mx-2">
                <span className="text-sm text-muted-foreground">Page</span>
                <input
                  type="number"
                  value={table.getState().pagination.pageIndex + 1}
                  onChange={(e) => {
                    const page = e.target.value ? Number(e.target.value) - 1 : 0;
                    table.setPageIndex(page);
                  }}
                  className="w-16 px-2 py-1 border border-border rounded bg-card text-foreground text-sm text-center"
                  min={1}
                  max={table.getPageCount()}
                />
                <span className="text-sm text-muted-foreground">of {table.getPageCount()}</span>
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <IconChevronRight className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <IconChevronsRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Status */}
        {table.getFilteredRowModel().rows.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <IconSatellite className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No satellites found matching your criteria</p>
            <Button variant="outline" size="sm" onClick={handleClearFilters} className="mt-2">
              Clear filters
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 