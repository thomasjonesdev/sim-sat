import React from 'react';
import type { Table } from '@tanstack/react-table';
import type { EnhancedTLEItem } from '@sim-sat/shared';
import { Button } from '@/components/ui/button';
import { defaultTableConfig } from '../config/tableConfig';

interface TablePaginationProps {
  table: Table<EnhancedTLEItem>;
  pageSizeOptions?: number[];
  className?: string;
}

export const TablePagination: React.FC<TablePaginationProps> = ({
  table,
  pageSizeOptions = defaultTableConfig.pagination.pageSizeOptions,
  className = ''
}) => {
  const FirstIcon = defaultTableConfig.icons.paginationFirst;
  const PrevIcon = defaultTableConfig.icons.paginationPrev;
  const NextIcon = defaultTableConfig.icons.paginationNext;
  const LastIcon = defaultTableConfig.icons.paginationLast;

  const pageState = table.getState().pagination;
  const filteredRows = table.getFilteredRowModel().rows;
  const pageCount = table.getPageCount();

  const startRow = pageState.pageIndex * pageState.pageSize + 1;
  const endRow = Math.min(
    (pageState.pageIndex + 1) * pageState.pageSize,
    filteredRows.length
  );

  return (
    <div className={`${defaultTableConfig.styling.controls.pagination} ${className}`}>
      {/* Info */}
      <div className="text-sm text-muted-foreground">
        Showing {startRow} to {endRow} of {filteredRows.length} satellites
      </div>
      
      {/* Controls */}
      <div className="flex items-center gap-2">
        {/* Page Size Selector */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Page size:</span>
          <select
            value={pageState.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="px-2 py-1 border border-border rounded bg-card text-foreground text-sm"
          >
            {pageSizeOptions.map(pageSize => (
              <option key={pageSize} value={pageSize}>
                {pageSize}
              </option>
            ))}
          </select>
        </div>
        
        {/* Navigation */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <FirstIcon className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <PrevIcon className="w-4 h-4" />
          </Button>
          
          {/* Page Number Input */}
          <div className="flex items-center gap-1 mx-2">
            <span className="text-sm text-muted-foreground">Page</span>
            <input
              type="number"
              value={pageState.pageIndex + 1}
              onChange={(e) => {
                const page = e.target.value ? Number(e.target.value) - 1 : 0;
                table.setPageIndex(page);
              }}
              className="w-16 px-2 py-1 border border-border rounded bg-card text-foreground text-sm text-center"
              min={1}
              max={pageCount}
            />
            <span className="text-sm text-muted-foreground">of {pageCount}</span>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <NextIcon className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.setPageIndex(pageCount - 1)}
            disabled={!table.getCanNextPage()}
          >
            <LastIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}; 